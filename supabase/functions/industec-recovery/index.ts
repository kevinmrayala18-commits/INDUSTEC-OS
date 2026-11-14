import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Content-Type": "application/json"
};
const respond = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status, headers:cors});
const generic = {message:"Si la cuenta está registrada y dispone de oportunidades, recibirá instrucciones por correo. Tras tres solicitudes, la siguiente queda pendiente de autorización del administrador."};
Deno.serve(async (req: Request) => {
  if(req.method === "OPTIONS") return new Response(null,{status:204,headers:cors});
  if(req.method !== "POST") return respond({error:"Método no permitido"},405);
  let input: Record<string,unknown> = {};
  try {input = await req.json()} catch {return respond(generic)}
  const identifier = String(input.email||"").trim().toLowerCase().slice(0,250);
  let email = identifier;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respond({error:"Introduce un correo electrónico válido"},400);
  const url = Deno.env.get("SUPABASE_URL")||"";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!url||!service) return respond({error:"Servicio de recuperación temporalmente no disponible"},503);
  try {
    const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
    // La respuesta es deliberadamente idéntica para correos existentes y no existentes.
    let authUser: {id:string,email?:string}|undefined;
    if(identifier.endsWith("@industec.com")){
      // Buscar alias en servidor sin revelar el correo real de recuperación.
      const {data:alias,error:aliasError}=await admin.from("employee_logins")
        .select("user_id").eq("login_alias",identifier).maybeSingle();
      if(aliasError)throw aliasError;
      if(alias){
        const {data:account,error:userError}=await admin.auth.admin.getUserById(alias.user_id);
        if(userError)throw userError;
        if(account.user?.email){
          authUser=account.user;
          email=account.user.email.toLowerCase();
        }
      }
    }else{
      for(let page=1;page<=10&&!authUser;page++){
        const {data,error}=await admin.auth.admin.listUsers({page,perPage:100});
        if(error) throw error;
        authUser=data.users?.find(u=>u.email?.trim().toLowerCase()===email);
        if((data.users?.length||0)<100)break;
      }
    }
    if(!authUser) return respond(generic);
    const {data:profile,error:pe}=await admin.from("profiles").select("organization_id,active").eq("id",authUser.id).maybeSingle();
    if(pe)throw pe;
    if(!profile?.organization_id||!profile.active)return respond(generic);
    const {data:prior,error:re}=await admin.from("account_recovery_requests").select("*").eq("user_id",authUser.id).maybeSingle();
    if(re)throw re;
    if(prior?.needs_admin)return respond(generic);
    if((prior?.attempt_count||0)>=3){
      const {error}=await admin.from("account_recovery_requests").upsert({
        user_id:authUser.id,organization_id:profile.organization_id,
        attempt_count:3,needs_admin:true,updated_at:new Date().toISOString()
      },{onConflict:"user_id"});
      if(error)throw error;
      return respond(generic);
    }
    // Las solicitudes de correo requieren un intervalo; la cuarta solicitud siempre se notifica.
    const now=Date.now();
    if(prior?.last_requested_at&&now-Date.parse(prior.last_requested_at)<60000)return respond(generic);
    // El correo se envía por el servicio oficial de recuperación de Supabase.
    const {error:resetError}=await admin.auth.resetPasswordForEmail(email);
    if(resetError)throw resetError;
    const {error:ue}=await admin.from("account_recovery_requests").upsert({
      user_id:authUser.id,organization_id:profile.organization_id,
      attempt_count:(prior?.attempt_count||0)+1,
      needs_admin:false,last_requested_at:new Date().toISOString(),updated_at:new Date().toISOString()
    },{onConflict:"user_id"});
    if(ue)throw ue;
    return respond(generic);
  }catch(err){
    console.error("INDUSTEC recovery:",err instanceof Error?err.message:"unknown");
    // Evitar enumeración de correos y filtración de fallos internos.
    return respond(generic);
  }
});