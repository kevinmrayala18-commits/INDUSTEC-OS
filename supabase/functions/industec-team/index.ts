import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const cors={
  "Access-Control-Allow-Origin":"*",
  "Access-Control-Allow-Methods":"POST, OPTIONS",
  "Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info",
  "Content-Type":"application/json"
};
const reply=(payload:unknown,status=200)=>new Response(JSON.stringify(payload),{status,headers:cors});
const allowedRoles=new Set(["Técnico","Supervisor","Administrador"]);

Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS")return new Response(null,{headers:cors,status:204});
  if(req.method!=="POST")return reply({error:"Método no permitido"},405);
  try{
    const bearer=req.headers.get("authorization")||"";
    const token=bearer.startsWith("Bearer ")?bearer.slice(7):"";
    if(!token)return reply({error:"Debes iniciar sesión con tu cuenta de empresa"},401);
    const url=Deno.env.get("SUPABASE_URL")||"";
    const anon=Deno.env.get("SUPABASE_ANON_KEY")||"";
    const secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
    if(!url||!anon||!secret)throw Error("Falta configuración interna del servidor");
    const authClient=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error:userError}=await authClient.auth.getUser(token);
    if(userError||!user)return reply({error:"Sesión remota inválida"},401);
    const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:actor,error:profileError}=await admin.from("profiles").select("organization_id,role,active").eq("id",user.id).maybeSingle();
    if(profileError||!actor?.active||!actor.organization_id)
      return reply({error:"Tu cuenta no tiene acceso a la empresa"},403);
    const input=await req.json().catch(()=>({}));
    const action=String(input.action||"");
    if(action==="update_my_name"){
      const name=String(input.name||"").trim().slice(0,100);
      if(name.length<3)return reply({error:"Introduce un nombre de al menos tres caracteres"},400);
      const {error}=await admin.from("profiles").update({full_name:name}).eq("id",user.id).eq("organization_id",actor.organization_id);
      if(error)throw error;
      return reply({ok:true,name});
    }
    if(actor.role!=="Administrador")
      return reply({error:"Solo un administrador remoto puede administrar otros usuarios"},403);
    if(action==="list"){
      const {data,error}=await admin.from("profiles").select("id,full_name,role,active,created_at").eq("organization_id",actor.organization_id).order("created_at",{ascending:true});
      if(error)throw error;
      const ids=(data||[]).map(p=>p.id);
      const aliasById=new Map<string,string>();
      if(ids.length){
        const {data:aliases,error:aliasError}=await admin.from("employee_logins").select("user_id,login_alias").in("user_id",ids);
        if(aliasError)throw aliasError;
        for(const a of aliases||[])aliasById.set(a.user_id,a.login_alias);
      }
      const members=await Promise.all((data||[]).map(async (m)=>{
        const {data:authData}=await admin.auth.admin.getUserById(m.id);
        return {...m,login_alias:aliasById.get(m.id)||"",email:authData?.user?.email||""};
      }));
      return reply({members});
    }
    if(action==="list_recovery"){
      const {data,error}=await admin.from("account_recovery_requests")
        .select("user_id,attempt_count,needs_admin,last_requested_at,updated_at")
        .eq("organization_id",actor.organization_id).eq("needs_admin",true)
        .order("updated_at",{ascending:false});
      if(error)throw error;
      const requests=await Promise.all((data||[]).map(async (entry)=>{
        const [profile,authData]=await Promise.all([
          admin.from("profiles").select("full_name,role").eq("id",entry.user_id).maybeSingle(),
          admin.auth.admin.getUserById(entry.user_id)
        ]);
        const {data:login}=await admin.from("employee_logins").select("login_alias").eq("user_id",entry.user_id).maybeSingle();
        return {id:entry.user_id,name:profile.data?.full_name||"Personal",login_alias:login?.login_alias||"",
          role:profile.data?.role||"",email:authData.data?.user?.email||"",
          attempts:entry.attempt_count,requested_at:entry.updated_at};
      }));
      return reply({requests});
    }
    if(action==="approve_recovery"){
      const id=String(input.id||"");
      const {data:target}=await admin.from("profiles").select("role").eq("id",id).eq("organization_id",actor.organization_id).maybeSingle();
      if(!target||target.role==="Administrador")return reply({error:"No autorizado"},403);
      const {error}=await admin.from("account_recovery_requests")
        .update({attempt_count:0,needs_admin:false,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()})
        .eq("user_id",id).eq("organization_id",actor.organization_id).eq("needs_admin",true);
      if(error)throw error;
      return reply({ok:true});
    }
    if(action==="create"){
      const name=String(input.name||"").trim().slice(0,100);
      const email=String(input.email||"").trim().toLowerCase().slice(0,250);
      const loginAlias=String(input.login_alias||"").trim().toLowerCase().slice(0,64);
      const password=String(input.password||"");
      const role=String(input.role||"Técnico");
      if(name.length<3||!/.+@.+\..+/.test(email)||email.endsWith("@industec.com")||
        !/^[a-z][a-z0-9._-]{2,31}@industec\.com$/.test(loginAlias)||
        password.length<10||password.length>128||!allowedRoles.has(role))
        return reply({error:"Completa nombre, identificador interno usuario@industec.com, correo real de recuperación, contraseña de 10 caracteres y un rol válido"},400);
      const {data:reserved}=await admin.from("employee_logins").select("user_id").eq("login_alias",loginAlias).maybeSingle();
      if(reserved)return reply({error:"Este identificador ya está registrado"},409);
      const {data:created,error:authError}=await admin.auth.admin.createUser({
        email,password,email_confirm:true,user_metadata:{full_name:name}
      });
      if(authError) return reply({error:authError.message},409);
      if(!created.user?.id)return reply({error:"No se creó la cuenta"},500);
      const {error:insertError}=await admin.from("profiles").insert({id:created.user.id,organization_id:actor.organization_id,full_name:name,role,active:true});
      if(insertError){
        await admin.auth.admin.deleteUser(created.user.id);
        throw insertError;
      }
      const {error:aliasError}=await admin.from("employee_logins").insert({
        user_id:created.user.id,organization_id:actor.organization_id,login_alias:loginAlias
      });
      if(aliasError){
        await admin.auth.admin.deleteUser(created.user.id);
        if(aliasError.code==="23505")return reply({error:"El identificador interno ya está ocupado"},409);
        throw aliasError;
      }
      return reply({ok:true,user:{id:created.user.id,full_name:name,role,email,login_alias:loginAlias}});
    }
    if(action==="reset_password"){
      const id=String(input.id||"");
      const password=String(input.password||"");
      if(password.length<10||password.length>128)return reply({error:"Contraseña temporal: mínimo 10 caracteres"},400);
      if(id===user.id)return reply({error:"Cambia tu propia contraseña desde Mi cuenta"},403);
      const {data:target,error:lookupError}=await admin.from("profiles").select("role").eq("id",id).eq("organization_id",actor.organization_id).maybeSingle();
      if(lookupError||!target||target.role==="Administrador")return reply({error:"No está permitido restablecer esa cuenta"},403);
      const {error:resetError}=await admin.auth.admin.updateUserById(id,{password});
      if(resetError)throw resetError;
      const {error:clearError}=await admin.from("account_recovery_requests")
        .update({attempt_count:0,needs_admin:false,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()})
        .eq("user_id",id).eq("organization_id",actor.organization_id);
      if(clearError)throw clearError;
      return reply({ok:true});
    }
    if(action==="set_active"){
      const id=String(input.id||"");
      const active=input.active===true;
      if(id===user.id)return reply({error:"No puedes desactivar tu propia cuenta"},400);
      const {data:target}=await admin.from("profiles").select("role").eq("id",id).eq("organization_id",actor.organization_id).maybeSingle();
      if(!target||target.role==="Administrador")return reply({error:"No puedes modificar administradores"},403);
      const {error}=await admin.from("profiles").update({active}).eq("id",id).eq("organization_id",actor.organization_id);
      if(error)throw error;
      return reply({ok:true});
    }
    return reply({error:"Operación no permitida"},400);
  }catch(err){
    console.error("INDUSTEC user management error",err);
    return reply({error:"No se pudo completar la operación. Revisa la conexión y vuelve a intentarlo."},500);
  }
});