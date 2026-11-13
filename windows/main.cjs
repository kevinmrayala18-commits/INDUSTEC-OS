'use strict';
/* INDUSTEC OS Beta — Windows desktop shell. No Node API exposed to web UI. */
const {app, BrowserWindow, protocol, net, shell} = require('electron');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const fs = require('node:fs');

const SCHEME='industec';
const ORIGIN='industec://app';
protocol.registerSchemesAsPrivileged([{
  scheme: SCHEME,
  privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}
}]);
app.setAppUserModelId('pe.com.industecaj.industecos.desktop');

const root=path.resolve(__dirname,'web');
function safePath(requestUrl){
  const parsed=new URL(requestUrl);
  if(parsed.protocol!==SCHEME+':'||parsed.hostname!=='app')return null;
  let relative;
  try{relative=decodeURIComponent(parsed.pathname.replace(/^\/+/,''))}catch{return null}
  relative=relative||'index.html';
  if(relative.includes('\0')||relative.includes('\\'))return null;
  const absolute=path.resolve(root,relative);
  if(absolute!==root&&!absolute.startsWith(root+path.sep))return null;
  return absolute;
}
function createWindow(){
  const win=new BrowserWindow({
    width:1440,height:900,minWidth:920,minHeight:650,
    title:'INDUSTEC OS Beta · Gestión Técnica',
    icon:path.join(__dirname,'web','assets','logo-integrado.png'),
    backgroundColor:'#edf3f8',
    autoHideMenuBar:true,
    webPreferences:{
      nodeIntegration:false,
      contextIsolation:true,
      sandbox:true,
      webSecurity:true,
      allowRunningInsecureContent:false
    }
  });
  win.webContents.setWindowOpenHandler(({url})=>{
    if(/^https:\/\//i.test(url))void shell.openExternal(url);
    return {action:'deny'};
  });
  win.webContents.on('will-navigate',(event,url)=>{
    if(!url.startsWith(ORIGIN+'/'))event.preventDefault();
  });
  void win.loadURL(ORIGIN+'/index.html');
}
app.whenReady().then(()=>{
  protocol.handle(SCHEME,async request=>{
    const filename=safePath(request.url);
    if(!filename)return new Response('Ruta inválida',{status:403});
    try{
      const st=await fs.promises.stat(filename);
      if(!st.isFile())return new Response('No encontrado',{status:404});
      return await net.fetch(pathToFileURL(filename).toString());
    }catch{return new Response('No encontrado',{status:404})}
  });
  createWindow();
  app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow()});
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
