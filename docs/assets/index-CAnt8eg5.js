(function(){const a=document.createElement("link").relList;if(a&&a.supports&&a.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))n(s);new MutationObserver(s=>{for(const i of s)if(i.type==="childList")for(const d of i.addedNodes)d.tagName==="LINK"&&d.rel==="modulepreload"&&n(d)}).observe(document,{childList:!0,subtree:!0});function t(s){const i={};return s.integrity&&(i.integrity=s.integrity),s.referrerPolicy&&(i.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?i.credentials="include":s.crossOrigin==="anonymous"?i.credentials="omit":i.credentials="same-origin",i}function n(s){if(s.ep)return;s.ep=!0;const i=t(s);fetch(s.href,i)}})();const Ta="modulepreload",ka=function(e,a){return new URL(e,a).href},Ot={},Ie=function(a,t,n){let s=Promise.resolve();if(t&&t.length>0){let d=function(_){return Promise.all(_.map(p=>Promise.resolve(p).then(b=>({status:"fulfilled",value:b}),b=>({status:"rejected",reason:b}))))};const m=document.getElementsByTagName("link"),u=document.querySelector("meta[property=csp-nonce]"),v=(u==null?void 0:u.nonce)||(u==null?void 0:u.getAttribute("nonce"));s=d(t.map(_=>{if(_=ka(_,n),_ in Ot)return;Ot[_]=!0;const p=_.endsWith(".css"),b=p?'[rel="stylesheet"]':"";if(!!n)for(let l=m.length-1;l>=0;l--){const h=m[l];if(h.href===_&&(!p||h.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${_}"]${b}`))return;const y=document.createElement("link");if(y.rel=p?"stylesheet":Ta,p||(y.as="script"),y.crossOrigin="",y.href=_,v&&y.setAttribute("nonce",v),document.head.appendChild(y),p)return new Promise((l,h)=>{y.addEventListener("load",l),y.addEventListener("error",()=>h(new Error(`Unable to preload CSS for ${_}`)))})}))}function i(d){const m=new Event("vite:preloadError",{cancelable:!0});if(m.payload=d,window.dispatchEvent(m),!m.defaultPrevented)throw d}return s.then(d=>{for(const m of d||[])m.status==="rejected"&&i(m.reason);return a().catch(i)})};/*! Capacitor: https://capacitorjs.com/ - MIT License */var xe;(function(e){e.Unimplemented="UNIMPLEMENTED",e.Unavailable="UNAVAILABLE"})(xe||(xe={}));class nt extends Error{constructor(a,t,n){super(a),this.message=a,this.code=t,this.data=n}}const xa=e=>{var a,t;return e!=null&&e.androidBridge?"android":!((t=(a=e==null?void 0:e.webkit)===null||a===void 0?void 0:a.messageHandlers)===null||t===void 0)&&t.bridge?"ios":"web"},La=e=>{const a=e.CapacitorCustomPlatform||null,t=e.Capacitor||{},n=t.Plugins=t.Plugins||{},s=()=>a!==null?a.name:xa(e),i=()=>s()!=="web",d=p=>{const b=v.get(p);return!!(b!=null&&b.platforms.has(s())||m(p))},m=p=>{var b;return(b=t.PluginHeaders)===null||b===void 0?void 0:b.find($=>$.name===p)},u=p=>e.console.error(p),v=new Map,_=(p,b={})=>{const $=v.get(p);if($)return console.warn(`Capacitor plugin "${p}" already registered. Cannot register plugins twice.`),$.proxy;const y=s(),l=m(p);let h;const w=async()=>(!h&&y in b?h=typeof b[y]=="function"?h=await b[y]():h=b[y]:a!==null&&!h&&"web"in b&&(h=typeof b.web=="function"?h=await b.web():h=b.web),h),q=(T,P)=>{var L,E;if(l){const M=l==null?void 0:l.methods.find(o=>P===o.name);if(M)return M.rtype==="promise"?o=>t.nativePromise(p,P.toString(),o):(o,c)=>t.nativeCallback(p,P.toString(),o,c);if(T)return(L=T[P])===null||L===void 0?void 0:L.bind(T)}else{if(T)return(E=T[P])===null||E===void 0?void 0:E.bind(T);throw new nt(`"${p}" plugin is not implemented on ${y}`,xe.Unimplemented)}},g=T=>{let P;const L=(...E)=>{const M=w().then(o=>{const c=q(o,T);if(c){const f=c(...E);return P=f==null?void 0:f.remove,f}else throw new nt(`"${p}.${T}()" is not implemented on ${y}`,xe.Unimplemented)});return T==="addListener"&&(M.remove=async()=>P()),M};return L.toString=()=>`${T.toString()}() { [capacitor code] }`,Object.defineProperty(L,"name",{value:T,writable:!1,configurable:!1}),L},A=g("addListener"),k=g("removeListener"),r=(T,P)=>{const L=A({eventName:T},P).then(o=>o),E=async()=>{const o=await L;await k({eventName:T,callbackId:o})},M=new Promise(o=>L.then(()=>o({remove:E})));return M.remove=async()=>{console.warn("Using addListener() without 'await' is deprecated."),await E()},M},N=new Proxy({},{get(T,P){switch(P){case"$$typeof":return;case"toJSON":return()=>({});case"addListener":return l?r:A;case"removeListener":return k;default:return g(P)}}});return n[p]=N,v.set(p,{name:p,proxy:N,platforms:new Set([...Object.keys(b),...l?[y]:[]])}),N};return t.convertFileSrc||(t.convertFileSrc=p=>p),t.getPlatform=s,t.handleError=u,t.isNativePlatform=i,t.isPluginAvailable=d,t.registerPlugin=_,t.Exception=nt,t.DEBUG=!!t.DEBUG,t.isLoggingEnabled=!!t.isLoggingEnabled,t},Sa=e=>e.Capacitor=La(e),ce=Sa(typeof globalThis<"u"?globalThis:typeof self<"u"?self:typeof window<"u"?window:typeof global<"u"?global:{}),pe=ce.registerPlugin;class kt{constructor(){this.listeners={},this.retainedEventArguments={},this.windowListeners={}}addListener(a,t){let n=!1;this.listeners[a]||(this.listeners[a]=[],n=!0),this.listeners[a].push(t);const i=this.windowListeners[a];i&&!i.registered&&this.addWindowListener(i),n&&this.sendRetainedArgumentsForEvent(a);const d=async()=>this.removeListener(a,t);return Promise.resolve({remove:d})}async removeAllListeners(){this.listeners={};for(const a in this.windowListeners)this.removeWindowListener(this.windowListeners[a]);this.windowListeners={}}notifyListeners(a,t,n){const s=this.listeners[a];if(!s){if(n){let i=this.retainedEventArguments[a];i||(i=[]),i.push(t),this.retainedEventArguments[a]=i}return}s.forEach(i=>i(t))}hasListeners(a){var t;return!!(!((t=this.listeners[a])===null||t===void 0)&&t.length)}registerWindowListener(a,t){this.windowListeners[t]={registered:!1,windowEventName:a,pluginEventName:t,handler:n=>{this.notifyListeners(t,n)}}}unimplemented(a="not implemented"){return new ce.Exception(a,xe.Unimplemented)}unavailable(a="not available"){return new ce.Exception(a,xe.Unavailable)}async removeListener(a,t){const n=this.listeners[a];if(!n)return;const s=n.indexOf(t);s!==-1&&this.listeners[a].splice(s,1),this.listeners[a].length||this.removeWindowListener(this.windowListeners[a])}addWindowListener(a){window.addEventListener(a.windowEventName,a.handler),a.registered=!0}removeWindowListener(a){a&&(window.removeEventListener(a.windowEventName,a.handler),a.registered=!1)}sendRetainedArgumentsForEvent(a){const t=this.retainedEventArguments[a];t&&(delete this.retainedEventArguments[a],t.forEach(n=>{this.notifyListeners(a,n)}))}}const Bt=e=>encodeURIComponent(e).replace(/%(2[346B]|5E|60|7C)/g,decodeURIComponent).replace(/[()]/g,escape),jt=e=>e.replace(/(%[\dA-F]{2})+/gi,decodeURIComponent);class Aa extends kt{async getCookies(){const a=document.cookie,t={};return a.split(";").forEach(n=>{if(n.length<=0)return;let[s,i]=n.replace(/=/,"CAP_COOKIE").split("CAP_COOKIE");s=jt(s).trim(),i=jt(i).trim(),t[s]=i}),t}async setCookie(a){try{const t=Bt(a.key),n=Bt(a.value),s=a.expires?`; expires=${a.expires.replace("expires=","")}`:"",i=(a.path||"/").replace("path=",""),d=a.url!=null&&a.url.length>0?`domain=${a.url}`:"";document.cookie=`${t}=${n||""}${s}; path=${i}; ${d};`}catch(t){return Promise.reject(t)}}async deleteCookie(a){try{document.cookie=`${a.key}=; Max-Age=0`}catch(t){return Promise.reject(t)}}async clearCookies(){try{const a=document.cookie.split(";")||[];for(const t of a)document.cookie=t.replace(/^ +/,"").replace(/=.*/,`=;expires=${new Date().toUTCString()};path=/`)}catch(a){return Promise.reject(a)}}async clearAllCookies(){try{await this.clearCookies()}catch(a){return Promise.reject(a)}}}pe("CapacitorCookies",{web:()=>new Aa});const Na=async e=>new Promise((a,t)=>{const n=new FileReader;n.onload=()=>{const s=n.result;a(s.indexOf(",")>=0?s.split(",")[1]:s)},n.onerror=s=>t(s),n.readAsDataURL(e)}),Ma=(e={})=>{const a=Object.keys(e);return Object.keys(e).map(s=>s.toLocaleLowerCase()).reduce((s,i,d)=>(s[i]=e[a[d]],s),{})},Da=(e,a=!0)=>e?Object.entries(e).reduce((n,s)=>{const[i,d]=s;let m,u;return Array.isArray(d)?(u="",d.forEach(v=>{m=a?encodeURIComponent(v):v,u+=`${i}=${m}&`}),u.slice(0,-1)):(m=a?encodeURIComponent(d):d,u=`${i}=${m}`),`${n}&${u}`},"").substr(1):null,qa=(e,a={})=>{const t=Object.assign({method:e.method||"GET",headers:e.headers},a),s=Ma(e.headers)["content-type"]||"";if(typeof e.data=="string")t.body=e.data;else if(s.includes("application/x-www-form-urlencoded")){const i=new URLSearchParams;for(const[d,m]of Object.entries(e.data||{}))i.set(d,m);t.body=i.toString()}else if(s.includes("multipart/form-data")||e.data instanceof FormData){const i=new FormData;if(e.data instanceof FormData)e.data.forEach((m,u)=>{i.append(u,m)});else for(const m of Object.keys(e.data))i.append(m,e.data[m]);t.body=i;const d=new Headers(t.headers);d.delete("content-type"),t.headers=d}else(s.includes("application/json")||typeof e.data=="object")&&(t.body=JSON.stringify(e.data));return t};class Pa extends kt{async request(a){const t=qa(a,a.webFetchExtra),n=Da(a.params,a.shouldEncodeUrlParams),s=n?`${a.url}?${n}`:a.url,i=await fetch(s,t),d=i.headers.get("content-type")||"";let{responseType:m="text"}=i.ok?a:{};d.includes("application/json")&&(m="json");let u,v;switch(m){case"arraybuffer":case"blob":v=await i.blob(),u=await Na(v);break;case"json":u=await i.json();break;case"document":case"text":default:u=await i.text()}const _={};return i.headers.forEach((p,b)=>{_[b]=p}),{data:u,headers:_,status:i.status,url:i.url}}async get(a){return this.request(Object.assign(Object.assign({},a),{method:"GET"}))}async post(a){return this.request(Object.assign(Object.assign({},a),{method:"POST"}))}async put(a){return this.request(Object.assign(Object.assign({},a),{method:"PUT"}))}async patch(a){return this.request(Object.assign(Object.assign({},a),{method:"PATCH"}))}async delete(a){return this.request(Object.assign(Object.assign({},a),{method:"DELETE"}))}}pe("CapacitorHttp",{web:()=>new Pa});var It;(function(e){e.Dark="DARK",e.Light="LIGHT",e.Default="DEFAULT"})(It||(It={}));var zt;(function(e){e.StatusBar="StatusBar",e.NavigationBar="NavigationBar"})(zt||(zt={}));class Ca extends kt{async setStyle(){this.unavailable("not available for web")}async setAnimation(){this.unavailable("not available for web")}async show(){this.unavailable("not available for web")}async hide(){this.unavailable("not available for web")}}pe("SystemBars",{web:()=>new Ca});const Ut=pe("App",{web:()=>Ie(()=>import("./web-Lf4mdIXh.js"),[],import.meta.url).then(e=>new e.AppWeb)});class Fa{constructor(a){this.sqlite=a,this._connectionDict=new Map}async initWebStore(){try{return await this.sqlite.initWebStore(),Promise.resolve()}catch(a){return Promise.reject(a)}}async saveToStore(a){try{return await this.sqlite.saveToStore({database:a}),Promise.resolve()}catch(t){return Promise.reject(t)}}async saveToLocalDisk(a){try{return await this.sqlite.saveToLocalDisk({database:a}),Promise.resolve()}catch(t){return Promise.reject(t)}}async getFromLocalDiskToStore(a){const t=a??!0;try{return await this.sqlite.getFromLocalDiskToStore({overwrite:t}),Promise.resolve()}catch(n){return Promise.reject(n)}}async echo(a){try{const t=await this.sqlite.echo({value:a});return Promise.resolve(t)}catch(t){return Promise.reject(t)}}async isSecretStored(){try{const a=await this.sqlite.isSecretStored();return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async setEncryptionSecret(a){try{return await this.sqlite.setEncryptionSecret({passphrase:a}),Promise.resolve()}catch(t){return Promise.reject(t)}}async changeEncryptionSecret(a,t){try{return await this.sqlite.changeEncryptionSecret({passphrase:a,oldpassphrase:t}),Promise.resolve()}catch(n){return Promise.reject(n)}}async clearEncryptionSecret(){try{return await this.sqlite.clearEncryptionSecret(),Promise.resolve()}catch(a){return Promise.reject(a)}}async checkEncryptionSecret(a){try{const t=await this.sqlite.checkEncryptionSecret({passphrase:a});return Promise.resolve(t)}catch(t){return Promise.reject(t)}}async addUpgradeStatement(a,t){try{return a.endsWith(".db")&&(a=a.slice(0,-3)),await this.sqlite.addUpgradeStatement({database:a,upgrade:t}),Promise.resolve()}catch(n){return Promise.reject(n)}}async createConnection(a,t,n,s,i){try{a.endsWith(".db")&&(a=a.slice(0,-3)),await this.sqlite.createConnection({database:a,encrypted:t,mode:n,version:s,readonly:i});const d=new Ht(a,i,this.sqlite),m=i?`RO_${a}`:`RW_${a}`;return this._connectionDict.set(m,d),Promise.resolve(d)}catch(d){return Promise.reject(d)}}async closeConnection(a,t){try{a.endsWith(".db")&&(a=a.slice(0,-3)),await this.sqlite.closeConnection({database:a,readonly:t});const n=t?`RO_${a}`:`RW_${a}`;return this._connectionDict.delete(n),Promise.resolve()}catch(n){return Promise.reject(n)}}async isConnection(a,t){const n={};a.endsWith(".db")&&(a=a.slice(0,-3));const s=t?`RO_${a}`:`RW_${a}`;return n.result=this._connectionDict.has(s),Promise.resolve(n)}async retrieveConnection(a,t){a.endsWith(".db")&&(a=a.slice(0,-3));const n=t?`RO_${a}`:`RW_${a}`;if(this._connectionDict.has(n)){const s=this._connectionDict.get(n);return typeof s<"u"?Promise.resolve(s):Promise.reject(`Connection ${a} is undefined`)}else return Promise.reject(`Connection ${a} does not exist`)}async getNCDatabasePath(a,t){try{const n=await this.sqlite.getNCDatabasePath({path:a,database:t});return Promise.resolve(n)}catch(n){return Promise.reject(n)}}async createNCConnection(a,t){try{await this.sqlite.createNCConnection({databasePath:a,version:t});const n=new Ht(a,!0,this.sqlite),s=`RO_${a})`;return this._connectionDict.set(s,n),Promise.resolve(n)}catch(n){return Promise.reject(n)}}async closeNCConnection(a){try{await this.sqlite.closeNCConnection({databasePath:a});const t=`RO_${a})`;return this._connectionDict.delete(t),Promise.resolve()}catch(t){return Promise.reject(t)}}async isNCConnection(a){const t={},n=`RO_${a})`;return t.result=this._connectionDict.has(n),Promise.resolve(t)}async retrieveNCConnection(a){if(this._connectionDict.has(a)){const t=`RO_${a})`,n=this._connectionDict.get(t);return typeof n<"u"?Promise.resolve(n):Promise.reject(`Connection ${a} is undefined`)}else return Promise.reject(`Connection ${a} does not exist`)}async isNCDatabase(a){try{const t=await this.sqlite.isNCDatabase({databasePath:a});return Promise.resolve(t)}catch(t){return Promise.reject(t)}}async retrieveAllConnections(){return this._connectionDict}async closeAllConnections(){const a=new Map;try{for(const t of this._connectionDict.keys()){const n=t.substring(3),s=t.substring(0,3)==="RO_";await this.sqlite.closeConnection({database:n,readonly:s}),a.set(t,null)}for(const t of a.keys())this._connectionDict.delete(t);return Promise.resolve()}catch(t){return Promise.reject(t)}}async checkConnectionsConsistency(){try{const a=[...this._connectionDict.keys()],t=[],n=[];for(const i of a)t.push(i.substring(0,2)),n.push(i.substring(3));const s=await this.sqlite.checkConnectionsConsistency({dbNames:n,openModes:t});return s.result||(this._connectionDict=new Map),Promise.resolve(s)}catch(a){return this._connectionDict=new Map,Promise.reject(a)}}async importFromJson(a){try{const t=await this.sqlite.importFromJson({jsonstring:a});return Promise.resolve(t)}catch(t){return Promise.reject(t)}}async isJsonValid(a){try{const t=await this.sqlite.isJsonValid({jsonstring:a});return Promise.resolve(t)}catch(t){return Promise.reject(t)}}async copyFromAssets(a){const t=a??!0;try{return await this.sqlite.copyFromAssets({overwrite:t}),Promise.resolve()}catch(n){return Promise.reject(n)}}async getFromHTTPRequest(a,t){const n=t??!0;try{return await this.sqlite.getFromHTTPRequest({url:a,overwrite:n}),Promise.resolve()}catch(s){return Promise.reject(s)}}async isDatabaseEncrypted(a){a.endsWith(".db")&&(a=a.slice(0,-3));try{const t=await this.sqlite.isDatabaseEncrypted({database:a});return Promise.resolve(t)}catch(t){return Promise.reject(t)}}async isInConfigEncryption(){try{const a=await this.sqlite.isInConfigEncryption();return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async isInConfigBiometricAuth(){try{const a=await this.sqlite.isInConfigBiometricAuth();return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async isDatabase(a){a.endsWith(".db")&&(a=a.slice(0,-3));try{const t=await this.sqlite.isDatabase({database:a});return Promise.resolve(t)}catch(t){return Promise.reject(t)}}async getDatabaseList(){try{const t=(await this.sqlite.getDatabaseList()).values;t.sort();const n={values:t};return Promise.resolve(n)}catch(a){return Promise.reject(a)}}async getMigratableDbList(a){const t=a||"default";try{const n=await this.sqlite.getMigratableDbList({folderPath:t});return Promise.resolve(n)}catch(n){return Promise.reject(n)}}async addSQLiteSuffix(a,t){const n=a||"default",s=t||[];try{const i=await this.sqlite.addSQLiteSuffix({folderPath:n,dbNameList:s});return Promise.resolve(i)}catch(i){return Promise.reject(i)}}async deleteOldDatabases(a,t){const n=a||"default",s=t||[];try{const i=await this.sqlite.deleteOldDatabases({folderPath:n,dbNameList:s});return Promise.resolve(i)}catch(i){return Promise.reject(i)}}async moveDatabasesAndAddSuffix(a,t){const n=a||"default",s=t||[];return this.sqlite.moveDatabasesAndAddSuffix({folderPath:n,dbNameList:s})}}class Ht{constructor(a,t,n){this.dbName=a,this.readonly=t,this.sqlite=n}getConnectionDBName(){return this.dbName}getConnectionReadOnly(){return this.readonly}async open(){try{return await this.sqlite.open({database:this.dbName,readonly:this.readonly}),Promise.resolve()}catch(a){return Promise.reject(a)}}async close(){try{return await this.sqlite.close({database:this.dbName,readonly:this.readonly}),Promise.resolve()}catch(a){return Promise.reject(a)}}async beginTransaction(){try{const a=await this.sqlite.beginTransaction({database:this.dbName});return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async commitTransaction(){try{const a=await this.sqlite.commitTransaction({database:this.dbName});return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async rollbackTransaction(){try{const a=await this.sqlite.rollbackTransaction({database:this.dbName});return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async isTransactionActive(){try{const a=await this.sqlite.isTransactionActive({database:this.dbName});return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async loadExtension(a){try{return await this.sqlite.loadExtension({database:this.dbName,path:a,readonly:this.readonly}),Promise.resolve()}catch(t){return Promise.reject(t)}}async enableLoadExtension(a){try{return await this.sqlite.enableLoadExtension({database:this.dbName,toggle:a,readonly:this.readonly}),Promise.resolve()}catch(t){return Promise.reject(t)}}async getUrl(){try{const a=await this.sqlite.getUrl({database:this.dbName,readonly:this.readonly});return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async getVersion(){try{const a=await this.sqlite.getVersion({database:this.dbName,readonly:this.readonly});return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async getTableList(){try{const a=await this.sqlite.getTableList({database:this.dbName,readonly:this.readonly});return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async execute(a,t=!0,n=!0){try{if(this.readonly)return Promise.reject("not allowed in read-only mode");{const s=await this.sqlite.execute({database:this.dbName,statements:a,transaction:t,readonly:!1,isSQL92:n});return Promise.resolve(s)}}catch(s){return Promise.reject(s)}}async query(a,t,n=!0){let s;try{return t&&t.length>0?s=await this.sqlite.query({database:this.dbName,statement:a,values:t,readonly:this.readonly,isSQL92:!0}):s=await this.sqlite.query({database:this.dbName,statement:a,values:[],readonly:this.readonly,isSQL92:n}),s=await this.reorderRows(s),Promise.resolve(s)}catch(i){return Promise.reject(i)}}async run(a,t,n=!0,s="no",i=!0){let d;try{return this.readonly?Promise.reject("not allowed in read-only mode"):(t&&t.length>0?d=await this.sqlite.run({database:this.dbName,statement:a,values:t,transaction:n,readonly:!1,returnMode:s,isSQL92:!0}):d=await this.sqlite.run({database:this.dbName,statement:a,values:[],transaction:n,readonly:!1,returnMode:s,isSQL92:i}),d.changes=await this.reorderRows(d.changes),Promise.resolve(d))}catch(m){return Promise.reject(m)}}async executeSet(a,t=!0,n="no",s=!0){let i;try{return this.readonly?Promise.reject("not allowed in read-only mode"):(i=await this.sqlite.executeSet({database:this.dbName,set:a,transaction:t,readonly:!1,returnMode:n,isSQL92:s}),i.changes=await this.reorderRows(i.changes),Promise.resolve(i))}catch(d){return Promise.reject(d)}}async isExists(){try{const a=await this.sqlite.isDBExists({database:this.dbName,readonly:this.readonly});return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async isTable(a){try{const t=await this.sqlite.isTableExists({database:this.dbName,table:a,readonly:this.readonly});return Promise.resolve(t)}catch(t){return Promise.reject(t)}}async isDBOpen(){try{const a=await this.sqlite.isDBOpen({database:this.dbName,readonly:this.readonly});return Promise.resolve(a)}catch(a){return Promise.reject(a)}}async delete(){try{return this.readonly?Promise.reject("not allowed in read-only mode"):(await this.sqlite.deleteDatabase({database:this.dbName,readonly:!1}),Promise.resolve())}catch(a){return Promise.reject(a)}}async createSyncTable(){try{if(this.readonly)return Promise.reject("not allowed in read-only mode");{const a=await this.sqlite.createSyncTable({database:this.dbName,readonly:!1});return Promise.resolve(a)}}catch(a){return Promise.reject(a)}}async setSyncDate(a){try{return this.readonly?Promise.reject("not allowed in read-only mode"):(await this.sqlite.setSyncDate({database:this.dbName,syncdate:a,readonly:!1}),Promise.resolve())}catch(t){return Promise.reject(t)}}async getSyncDate(){try{const a=await this.sqlite.getSyncDate({database:this.dbName,readonly:this.readonly});let t="";return a.syncDate>0&&(t=new Date(a.syncDate*1e3).toISOString()),Promise.resolve(t)}catch(a){return Promise.reject(a)}}async exportToJson(a,t=!1){try{const n=await this.sqlite.exportToJson({database:this.dbName,jsonexportmode:a,readonly:this.readonly,encrypted:t});return Promise.resolve(n)}catch(n){return Promise.reject(n)}}async deleteExportedRows(){try{return this.readonly?Promise.reject("not allowed in read-only mode"):(await this.sqlite.deleteExportedRows({database:this.dbName,readonly:!1}),Promise.resolve())}catch(a){return Promise.reject(a)}}async executeTransaction(a,t=!0){let n=0,s=!1;if(this.readonly)return Promise.reject("not allowed in read-only mode");if(await this.sqlite.beginTransaction({database:this.dbName}),s=await this.sqlite.isTransactionActive({database:this.dbName}),!s)return Promise.reject("After Begin Transaction, no transaction active");try{for(const m of a){if(typeof m!="object"||!("statement"in m))throw new Error("Error a task.statement must be provided");if("values"in m&&m.values&&m.values.length>0){const u=m.statement.toUpperCase().includes("RETURNING")?"all":"no",v=await this.sqlite.run({database:this.dbName,statement:m.statement,values:m.values,transaction:!1,readonly:!1,returnMode:u,isSQL92:t});if(v.changes.changes<0)throw new Error("Error in transaction method run ");n+=v.changes.changes}else{const u=await this.sqlite.execute({database:this.dbName,statements:m.statement,transaction:!1,readonly:!1});if(u.changes.changes<0)throw new Error("Error in transaction method execute ");n+=u.changes.changes}}const i=await this.sqlite.commitTransaction({database:this.dbName});n+=i.changes.changes;const d={changes:{changes:n}};return Promise.resolve(d)}catch(i){const d=i.message?i.message:i;return await this.sqlite.rollbackTransaction({database:this.dbName}),Promise.reject(d)}}async reorderRows(a){const t=a;if(a!=null&&a.values&&typeof a.values[0]=="object"&&Object.keys(a.values[0]).includes("ios_columns")){const n=a.values[0].ios_columns,s=[];for(let i=1;i<a.values.length;i++){const d=a.values[i],m={};for(const u of n)m[u]=d[u];s.push(m)}t.values=s}return Promise.resolve(t)}}const Oa=pe("CapacitorSQLite",{web:()=>Ie(()=>import("./web-CowWZm7p.js"),[],import.meta.url).then(e=>new e.CapacitorSQLiteWeb),electron:()=>window.CapacitorCustomPlatform.plugins.CapacitorSQLite}),Ze=[{id:"salary",name:"Salario",type:"income",color:"#2E8B57",icon:"banknote",is_default:1,sort_order:1},{id:"cdt_yield",name:"Rendimientos CDT",type:"income",color:"#0D8088",icon:"trending",is_default:1,sort_order:2},{id:"other_income",name:"Otros ingresos",type:"income",color:"#24824E",icon:"trending",is_default:1,sort_order:3},{id:"rent",name:"Alquiler",type:"expense",color:"#9B6B1E",icon:"home",is_default:1,sort_order:4},{id:"subs",name:"Suscripciones",type:"expense",color:"#7B4FD4",icon:"tv",is_default:1,sort_order:5},{id:"transport",name:"Transporte (moto)",type:"expense",color:"#2B60C9",icon:"bike",is_default:1,sort_order:6},{id:"food",name:"Alimentación",type:"expense",color:"#DC6A26",icon:"utensils",is_default:1,sort_order:7},{id:"services",name:"Servicios",type:"expense",color:"#12919B",icon:"zap",is_default:1,sort_order:8},{id:"other_expense",name:"Otros gastos",type:"expense",color:"#64748B",icon:"wallet",is_default:1,sort_order:9},{id:"j3d_sale",name:"Venta 3D",type:"income",color:"#1864EB",icon:"box",is_default:1,sort_order:10},{id:"j3d_filament",name:"Filamento",type:"expense",color:"#7B4FD4",icon:"layers",is_default:1,sort_order:11},{id:"j3d_supplies",name:"Insumos 3D",type:"expense",color:"#0D8088",icon:"wrench",is_default:1,sort_order:12}],Ba=[{version:1,statements:[`CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL
      );`,`CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
      );`,`CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        balance INTEGER NOT NULL DEFAULT 0,
        color TEXT,
        gradient TEXT,
        tag TEXT,
        credit_limit INTEGER DEFAULT 0,
        cut_day INTEGER,
        pay_day INTEGER,
        cdt_opened INTEGER DEFAULT 0,
        cdt_term_months INTEGER,
        cdt_rate REAL,
        cdt_maturity_date TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0
      );`,`CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        color TEXT NOT NULL,
        icon TEXT NOT NULL,
        is_default INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0
      );`,`CREATE TABLE IF NOT EXISTS planned_items (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category_id TEXT NOT NULL,
        type TEXT NOT NULL,
        amount INTEGER NOT NULL DEFAULT 0,
        frequency TEXT NOT NULL DEFAULT 'monthly',
        weekly_base INTEGER,
        pay_day INTEGER,
        account_id TEXT,
        subscription_brand TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );`,`CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        amount INTEGER NOT NULL,
        category_id TEXT,
        account_id TEXT NOT NULL,
        to_account_id TEXT,
        planned_item_id TEXT,
        planned_period TEXT,
        date TEXT NOT NULL,
        note TEXT,
        is_business INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );`,`CREATE UNIQUE INDEX IF NOT EXISTS idx_tx_planned_unique
        ON transactions(planned_item_id, planned_period)
        WHERE planned_item_id IS NOT NULL AND planned_period IS NOT NULL;`,`CREATE TABLE IF NOT EXISTS goals (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        target_amount INTEGER NOT NULL,
        saved_amount INTEGER NOT NULL DEFAULT 0,
        target_date TEXT,
        image_key TEXT NOT NULL DEFAULT 'ahorro',
        plan_type TEXT,
        monthly_contribution INTEGER DEFAULT 0,
        created_at TEXT NOT NULL
      );`,`CREATE TABLE IF NOT EXISTS print_quotes (
        id TEXT PRIMARY KEY,
        mode TEXT NOT NULL,
        total_grams REAL NOT NULL,
        price_per_kg INTEGER NOT NULL,
        hours INTEGER NOT NULL DEFAULT 0,
        minutes INTEGER NOT NULL DEFAULT 0,
        watts INTEGER NOT NULL DEFAULT 150,
        kwh_price INTEGER NOT NULL DEFAULT 920,
        wear_per_hour INTEGER NOT NULL DEFAULT 1200,
        packaging INTEGER NOT NULL DEFAULT 0,
        failure_pct REAL NOT NULL DEFAULT 5,
        profit_pct REAL NOT NULL DEFAULT 45,
        material_cost INTEGER NOT NULL DEFAULT 0,
        total_cost INTEGER NOT NULL DEFAULT 0,
        suggested_price INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );`,`CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        due_date TEXT,
        km_target INTEGER,
        note TEXT,
        completed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );`]},{version:2,statements:["ALTER TABLE planned_items ADD COLUMN weekday INTEGER;"]},{version:3,statements:["ALTER TABLE goals ADD COLUMN account_id TEXT;","ALTER TABLE goals ADD COLUMN goal_type TEXT DEFAULT 'general';","ALTER TABLE goals ADD COLUMN recurring_months INTEGER DEFAULT 0;","ALTER TABLE goals ADD COLUMN cycle_number INTEGER DEFAULT 1;",`CREATE TABLE IF NOT EXISTS products_3d (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        mode TEXT NOT NULL,
        total_grams REAL NOT NULL,
        price_per_kg INTEGER NOT NULL,
        hours INTEGER NOT NULL DEFAULT 0,
        minutes INTEGER NOT NULL DEFAULT 0,
        cost INTEGER NOT NULL DEFAULT 0,
        min_price INTEGER NOT NULL DEFAULT 0,
        sale_price INTEGER NOT NULL DEFAULT 0,
        profit INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );`]},{version:4,statements:[`CREATE TABLE IF NOT EXISTS moto_odometer (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        km INTEGER NOT NULL DEFAULT 0,
        updated_date TEXT,
        weekly_reminder INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );`,`CREATE TABLE IF NOT EXISTS moto_logs (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        date TEXT,
        date_unknown INTEGER NOT NULL DEFAULT 0,
        km INTEGER,
        km_unknown INTEGER NOT NULL DEFAULT 0,
        notes TEXT,
        workshop TEXT,
        cost INTEGER,
        register_expense INTEGER NOT NULL DEFAULT 0,
        account_id TEXT,
        expense_date TEXT,
        transaction_id TEXT,
        created_at TEXT NOT NULL
      );`,`CREATE TABLE IF NOT EXISTS moto_reminders (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL UNIQUE,
        mode TEXT NOT NULL,
        interval_km INTEGER,
        interval_days INTEGER,
        due_date TEXT,
        last_notified_key TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );`,`CREATE TABLE IF NOT EXISTS moto_docs (
        doc_type TEXT PRIMARY KEY,
        due_date TEXT,
        notes TEXT,
        updated_at TEXT NOT NULL
      );`]},{version:5,statements:["ALTER TABLE transactions ADD COLUMN scheduled_date TEXT;",`CREATE TABLE IF NOT EXISTS filaments (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        material TEXT NOT NULL DEFAULT 'PLA+',
        color_hex TEXT NOT NULL,
        color_name TEXT,
        brand TEXT,
        price_per_kg INTEGER NOT NULL DEFAULT 80000,
        remaining_grams INTEGER NOT NULL DEFAULT 1000,
        created_at TEXT NOT NULL
      );`]},{version:6,statements:[`CREATE TABLE IF NOT EXISTS note_groups (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT '#1864EB',
        created_at TEXT NOT NULL
      );`,`CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT,
        group_id TEXT,
        reminder_at TEXT,
        reminder_enabled INTEGER NOT NULL DEFAULT 0,
        pinned INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,`UPDATE accounts SET active = 0
       WHERE type = 'cdt'
         AND id IN ('acc_cdt_negocio', 'acc_cdt_estudio', 'acc_cdt_bancolombia')
         AND balance = 0
         AND id NOT IN (SELECT account_id FROM transactions WHERE account_id IS NOT NULL)
         AND id NOT IN (SELECT to_account_id FROM transactions WHERE to_account_id IS NOT NULL);`,`UPDATE goals SET account_id = NULL
       WHERE account_id IN (SELECT id FROM accounts WHERE active = 0);`]}],ja=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"],et=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];function C(e,{signed:a=!1}={}){const t=Math.round(Number(e)||0),n=Math.abs(t).toString().replace(/\B(?=(\d{3})+(?!\d))/g,".");return t<0?`-COP$${n}`:a&&t>0?`+COP$${n}`:`COP$${n}`}function Pe(e,a){return`${ja[a]} ${e}`}function na(e,a){const t=et[a];return`${t.charAt(0).toUpperCase()+t.slice(1)} de ${e}`}function tt(e,a){return`${Number(a)} de ${et[e]}`}function H(e){return Math.max(0,Math.round(Number(e)||0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g,".")}function G(e){const a=String(e||"").replace(/\D+/g,"");return a?Math.min(999999999999,parseInt(a,10)||0):0}function yt(e){const a=Math.round(Number(e)||0);return a>=1e6?`$${(a/1e6).toFixed(a%1e6===0?0:1).replace(".",",")}M`:a>=1e3?`$${Math.round(a/1e3)}k`:`$${a}`}function we(e){const a=new Date;return a.setDate(1),a.setMonth(a.getMonth()+Math.max(1,Math.ceil(e))),{year:a.getFullYear(),month:a.getMonth(),iso:`${a.getFullYear()}-${String(a.getMonth()+1).padStart(2,"0")}-01`,label:`${et[a.getMonth()]} de ${a.getFullYear()}`}}function me(e,a,t){return`${e}-${String(a+1).padStart(2,"0")}-${String(t).padStart(2,"0")}`}function W(){const e=new Date;return me(e.getFullYear(),e.getMonth(),e.getDate())}const Ia=["","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];function Te(e){return Ia[Number(e)]||"Lunes"}function xt(e,a,t){const n=Math.min(7,Math.max(1,Number(t)||1)),s=sa(e,a),i=[];for(let d=1;d<=s;d++){const m=new Date(e,a,d).getDay();(m===0?7:m)===n&&i.push(d)}return i}function ae(e,a=30){const[t,n,s]=String(e||W()).split("-").map(Number),i=new Date(t,(n||1)-1,s||1);return i.setDate(i.getDate()+Number(a||0)),me(i.getFullYear(),i.getMonth(),i.getDate())}function za(e,a=6){const[t,n,s]=String(e||W()).split("-").map(Number),i=new Date(t,(n||1)-1+Number(a||0),s||1);return me(i.getFullYear(),i.getMonth(),i.getDate())}function gt(e,a=W()){if(!e)return null;const[t,n,s]=String(e).split("-").map(Number),[i,d,m]=String(a).split("-").map(Number),u=new Date(t,(n||1)-1,s||1),v=new Date(i,(d||1)-1,m||1);return Math.round((u.getTime()-v.getTime())/864e5)}function Ua(e){if(!e)return 1;const[a,t,n]=String(e).split("-").map(Number),s=new Date,i=(a-s.getFullYear())*12+(t-1-s.getMonth())+(n>=s.getDate()?0:-1);return Math.max(1,i)}function ne(e){if(!e)return"Sin fecha";const[a,t,n]=String(e).split("-").map(Number);return!a||!t||!n?e:`${n} de ${et[t-1]} de ${a}`}function je(e,a,t){const n=new Date(e,a+t,1);return{year:n.getFullYear(),month:n.getMonth()}}function Lt(e,a,t){const n=new Date(e,a+1,0).getDate();return Math.min(Math.max(1,Number(t)||1),n)}function sa(e,a){return new Date(e,a+1,0).getDate()}function Ha(e,a){return(new Date(e,a,1).getDay()+6)%7}const st="jfinanzas_db",ia="jfinanzas_web_db_v1";let Ne=null,O=null,R=!1,it=!1,D=null;function Ce(){return{settings:{},accounts:[],categories:Ze.map(e=>({...e})),planned_items:[],transactions:[],goals:[],products_3d:[],print_quotes:[],reminders:[],moto_odometer:{id:1,km:0,updated_date:null,weekly_reminder:0,updated_at:new Date().toISOString()},moto_logs:[],moto_reminders:[],moto_docs:[],filaments:[],note_groups:[],notes:[]}}function Ga(){try{const e=localStorage.getItem(ia);if(!e){D=Ce(),J();return}const a=JSON.parse(e);D={...Ce(),...a};const t=new Set((D.categories||[]).map(n=>n.id));for(const n of Ze)t.has(n.id)||D.categories.push({...n})}catch{D=Ce()}}function J(){try{localStorage.setItem(ia,JSON.stringify(D))}catch{}}async function St(){for(const e of Ze)await O.run(`INSERT OR IGNORE INTO categories (id, name, type, color, icon, is_default, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,[e.id,e.name,e.type,e.color,e.icon,e.is_default,e.sort_order])}async function Ra(){if(D.settings.cdt_cleanup_v6==="1")return;const e=new Set(["acc_cdt_negocio","acc_cdt_estudio","acc_cdt_bancolombia"]),a=new Set;for(const n of D.transactions||[])n.account_id&&a.add(n.account_id),n.to_account_id&&a.add(n.to_account_id);const t=new Set;for(const n of D.accounts||[])n.type==="cdt"&&e.has(n.id)&&Number(n.balance||0)===0&&!a.has(n.id)&&(n.active=0,t.add(n.id));if(t.size>0)for(const n of D.goals||[])n.account_id&&t.has(n.account_id)&&(n.account_id=null);D.settings.cdt_cleanup_v6="1",J()}async function oa(e,a=null){if(!R)return Object.prototype.hasOwnProperty.call(D.settings,e)?D.settings[e]:a;const t=await O.query("SELECT value FROM settings WHERE key = ?",[e]);return t.values&&t.values.length>0?t.values[0].value:a}async function Va(){await O.execute("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);");const e=await O.query("SELECT version FROM schema_migrations;"),a=new Set((e.values||[]).map(t=>Number(t.version)));for(const t of Ba)if(!a.has(t.version)){for(const n of t.statements)await O.execute(n);await O.run("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",[t.version,new Date().toISOString()])}await St()}async function X(){if(it)return;if(R=ce.isNativePlatform(),!R){Ga(),it=!0,await Ra();return}Ne=new Fa(Oa);const e=await Ne.checkConnectionsConsistency(),a=(await Ne.isConnection(st,!1)).result;e.result&&a?O=await Ne.retrieveConnection(st,!1):O=await Ne.createConnection(st,!1,"no-encryption",1,!1),await O.open(),await Va(),it=!0}async function vt(e,a=null){return await X(),oa(e,a)}async function Fe(e,a){await X();const t=a==null?"":String(a);if(!R){D.settings[e]=t,J();return}await O.run(`INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,[e,t])}async function Xa(){return await vt("onboarding_completed","0")==="1"}async function ra(){return await X(),R?(await O.query("SELECT * FROM categories ORDER BY sort_order ASC")).values||[]:[...D.categories].sort((a,t)=>a.sort_order-t.sort_order)}async function ze(){return await X(),R?(await O.query("SELECT * FROM accounts WHERE active = 1 ORDER BY sort_order ASC")).values||[]:D.accounts.filter(a=>a.active!==0).sort((a,t)=>a.sort_order-t.sort_order)}async function ot(e){await X();const t={id:e.id||`acc_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,name:String(e.name||"").trim(),type:e.type||"bank",balance:Math.round(Number(e.balance)||0),color:e.color||"#1864EB",gradient:e.gradient||"linear-gradient(135deg, #1E293B 0%, #334155 100%)",tag:e.tag||"Cuenta",credit_limit:Math.round(Number(e.credit_limit)||0),cut_day:e.cut_day??null,pay_day:e.pay_day??null,cdt_opened:e.cdt_opened?1:0,cdt_term_months:e.cdt_term_months??null,cdt_rate:e.cdt_rate??null,cdt_maturity_date:e.cdt_maturity_date||null,active:1,sort_order:e.sort_order||20};return R?(await O.run(`INSERT INTO accounts (
      id, name, type, balance, color, gradient, tag,
      credit_limit, cut_day, pay_day,
      cdt_opened, cdt_term_months, cdt_rate, cdt_maturity_date,
      active, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,[t.id,t.name,t.type,t.balance,t.color,t.gradient,t.tag,t.credit_limit,t.cut_day,t.pay_day,t.cdt_opened,t.cdt_term_months,t.cdt_rate,t.cdt_maturity_date,t.sort_order]),t):(D.accounts.push(t),J(),t)}async function Re(e,a){var i;if(await X(),!R){const d=D.accounts.find(m=>m.id===e);return d?(Object.assign(d,a),d.balance!==void 0&&(d.balance=Math.round(Number(d.balance)||0)),d.credit_limit!==void 0&&(d.credit_limit=Math.round(Number(d.credit_limit)||0)),J(),d):null}const n=(i=(await O.query("SELECT * FROM accounts WHERE id = ? LIMIT 1",[e])).values)==null?void 0:i[0];if(!n)return null;const s={...n,...a};return await O.run(`UPDATE accounts SET
      name = ?, balance = ?, credit_limit = ?, cut_day = ?, pay_day = ?,
      cdt_opened = ?, cdt_term_months = ?, cdt_rate = ?, cdt_maturity_date = ?, active = ?
     WHERE id = ?`,[String(s.name||"").trim(),Math.round(Number(s.balance)||0),Math.round(Number(s.credit_limit)||0),s.cut_day??null,s.pay_day??null,s.cdt_opened?1:0,s.cdt_term_months??null,s.cdt_rate!==""&&s.cdt_rate!==null&&s.cdt_rate!==void 0?Number(s.cdt_rate):null,s.cdt_maturity_date||null,s.active===0?0:1,e]),s}async function Wa(e){if(await X(),!R){const a=D.accounts.find(t=>t.id===e);a&&(a.active=0);for(const t of D.goals||[])t.account_id===e&&(t.account_id=null);J();return}await O.run("UPDATE accounts SET active = 0 WHERE id = ?",[e]),await O.run("UPDATE goals SET account_id = NULL WHERE account_id = ?",[e])}async function At(){return await X(),R?(await O.query("SELECT * FROM planned_items WHERE active = 1 ORDER BY created_at ASC")).values||[]:D.planned_items.filter(a=>a.active!==0)}async function Ya(e,a){await X();const t=`${e}-${String(a+1).padStart(2,"0")}`;return R?(await O.query("SELECT * FROM transactions WHERE date LIKE ? ORDER BY date ASC, created_at ASC",[`${t}%`])).values||[]:D.transactions.filter(s=>String(s.date||"").startsWith(t)).sort((s,i)=>String(s.date).localeCompare(String(i.date)))}async function Ja(e,a){await X();const t=`${e}-${String(a+1).padStart(2,"0")}`;if(!R){const s=D.transactions.filter(i=>i.planned_item_id&&i.planned_period&&(i.planned_period===t||String(i.planned_period).startsWith(`${t}-`)));return new Set(s.map(i=>`${i.planned_item_id}::${i.planned_period}`))}const n=await O.query(`SELECT planned_item_id, planned_period FROM transactions
     WHERE planned_item_id IS NOT NULL
       AND (planned_period = ? OR planned_period LIKE ?)`,[t,`${t}-%`]);return new Set((n.values||[]).map(s=>`${s.planned_item_id}::${s.planned_period}`))}async function Ka(){return await X(),R?(await O.query("SELECT * FROM goals ORDER BY created_at ASC")).values||[]:[...D.goals]}async function Nt(e){await X();const a=e.id||`goal_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,t={id:a,name:String(e.name||"Meta de ahorro").trim(),target_amount:Math.max(0,Math.round(Number(e.target_amount)||0)),saved_amount:Math.max(0,Math.round(Number(e.saved_amount)||0)),target_date:e.target_date||null,image_key:e.image_key||"ahorro",plan_type:e.plan_type||null,monthly_contribution:Math.max(0,Math.round(Number(e.monthly_contribution)||0)),account_id:e.account_id||null,goal_type:e.goal_type||"general",recurring_months:Math.max(0,Number(e.recurring_months)||0),cycle_number:Math.max(1,Number(e.cycle_number)||1),created_at:e.created_at||new Date().toISOString()};if(!R){const n=D.goals.findIndex(s=>s.id===a);return n>=0?D.goals[n]=t:D.goals.push(t),J(),t}return await O.run(`INSERT INTO goals (
      id, name, target_amount, saved_amount, target_date,
      image_key, plan_type, monthly_contribution,
      account_id, goal_type, recurring_months, cycle_number, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      target_amount = excluded.target_amount,
      saved_amount = excluded.saved_amount,
      target_date = excluded.target_date,
      image_key = excluded.image_key,
      plan_type = excluded.plan_type,
      monthly_contribution = excluded.monthly_contribution,
      account_id = excluded.account_id,
      goal_type = excluded.goal_type,
      recurring_months = excluded.recurring_months,
      cycle_number = excluded.cycle_number`,[t.id,t.name,t.target_amount,t.saved_amount,t.target_date,t.image_key,t.plan_type,t.monthly_contribution,t.account_id,t.goal_type,t.recurring_months,t.cycle_number,t.created_at]),t}async function Qa(e){if(await X(),!R){D.goals=D.goals.filter(a=>a.id!==e),J();return}await O.run("DELETE FROM goals WHERE id = ?",[e])}async function Za({accounts:e=[],plannedItems:a=[],goals:t=[],goal:n=null,julifor3dEstimate:s=null,selectedPlan:i=null}){await X();const d=new Date().toISOString(),m=t.length>0?t:n?[n]:[];if(!R){D.accounts=e.map((u,v)=>({...u,active:1,sort_order:v+1})),D.planned_items=a.map(u=>({...u,active:1,created_at:d})),D.goals=m.filter(u=>Number(u.target_amount)>0).map(u=>({...u,account_id:u.account_id||null,goal_type:u.goal_type||"general",recurring_months:Number(u.recurring_months)||0,cycle_number:Number(u.cycle_number)||1,created_at:d})),D.settings.onboarding_completed="1",s!==null&&s!==""&&Number(s)>0?D.settings.julifor3d_estimated_monthly=String(Math.round(Number(s))):delete D.settings.julifor3d_estimated_monthly,i&&(D.settings.selected_plan=i),J();return}await O.run("DELETE FROM accounts"),await O.run("DELETE FROM planned_items"),await O.run("DELETE FROM goals");for(let u=0;u<e.length;u++){const v=e[u];await O.run(`INSERT INTO accounts (
        id, name, type, balance, color, gradient, tag,
        credit_limit, cut_day, pay_day,
        cdt_opened, cdt_term_months, cdt_rate, cdt_maturity_date,
        active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,[v.id,v.name,v.type,Math.round(Number(v.balance)||0),v.color||null,v.gradient||null,v.tag||null,Math.round(Number(v.credit_limit)||0),v.cut_day??null,v.pay_day??null,v.cdt_opened?1:0,v.cdt_term_months??null,v.cdt_rate??null,v.cdt_maturity_date||null,u+1])}for(const u of a)await O.run(`INSERT INTO planned_items (
        id, name, category_id, type, amount, frequency,
        weekly_base, pay_day, weekday, account_id, subscription_brand, active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,[u.id,u.name,u.category_id,u.type,Math.round(Number(u.amount)||0),u.frequency||"monthly",u.weekly_base!==void 0&&u.weekly_base!==null?Math.round(Number(u.weekly_base)):null,u.pay_day??null,u.weekday??null,u.account_id||null,u.subscription_brand||null,d]);for(const u of m)!u||Number(u.target_amount)<=0||await Nt({...u,created_at:d});await Fe("onboarding_completed","1"),s!==null&&s!==""&&Number(s)>0?await Fe("julifor3d_estimated_monthly",Math.round(Number(s))):await O.run("DELETE FROM settings WHERE key = 'julifor3d_estimated_monthly'"),i&&await Fe("selected_plan",i)}async function _e(e,a=1){const t=Math.abs(Math.round(Number(e.amount)||0))*a;if(t===0)return;const n=async(s,i)=>{if(!(!s||i===0)){if(!R){const d=D.accounts.find(m=>m.id===s);d&&(d.balance=Math.round((Number(d.balance)||0)+i),d.type==="cdt"&&d.balance>0&&(d.cdt_opened=1));return}await O.run("UPDATE accounts SET balance = balance + ? WHERE id = ?",[i,s]),i>0&&await O.run("UPDATE accounts SET cdt_opened = 1 WHERE id = ? AND type = 'cdt'",[s])}};e.type==="income"?await n(e.account_id,t):e.type==="expense"?await n(e.account_id,-t):e.type==="transfer"&&(await n(e.account_id,-t),await n(e.to_account_id,t))}async function Se({type:e,amount:a,category_id:t=null,account_id:n,to_account_id:s=null,planned_item_id:i=null,planned_period:d=null,scheduled_date:m=null,date:u,note:v="",is_business:_=0}){await X();const p=Math.abs(Math.round(Number(a)||0));if(p<=0)throw new Error("El valor debe ser mayor a COP$0");if(!n)throw new Error("Selecciona una cuenta");if(i&&d)if(R){const $=await O.query("SELECT id FROM transactions WHERE planned_item_id = ? AND planned_period = ? LIMIT 1",[i,d]);if($.values&&$.values.length>0)return{duplicate:!0,transaction:$.values[0]}}else{const $=D.transactions.find(y=>y.planned_item_id===i&&y.planned_period===d);if($)return{duplicate:!0,transaction:$}}const b={id:`tx_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,type:e,amount:p,category_id:t,account_id:n,to_account_id:s,planned_item_id:i,planned_period:d,scheduled_date:m||null,date:u||W(),note:String(v||"").trim(),is_business:_?1:0,created_at:new Date().toISOString()};return R?(await O.run(`INSERT INTO transactions (
      id, type, amount, category_id, account_id, to_account_id,
      planned_item_id, planned_period, scheduled_date, date, note, is_business, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[b.id,b.type,b.amount,b.category_id,b.account_id,b.to_account_id,b.planned_item_id,b.planned_period,b.scheduled_date,b.date,b.note,b.is_business,b.created_at]),await _e(b,1),{duplicate:!1,transaction:b}):(D.transactions.push(b),await _e(b,1),J(),{duplicate:!1,transaction:b})}async function ca({fromAccountId:e,cdtAccountId:a,amount:t,date:n=W(),newRate:s=null,newMaturityDate:i=null,note:d="Aporte al CDT"}){const m=await Se({type:"transfer",amount:t,account_id:e,to_account_id:a,date:n,note:d,is_business:0}),u=i||ae(n,30),v={cdt_opened:1,cdt_term_months:1,cdt_maturity_date:u};return s!==null&&s!==""&&!Number.isNaN(Number(s))&&(v.cdt_rate=Number(s)),await Re(a,v),{...m,nextMaturity:u}}async function en({cdtAccountId:e,amount:a,date:t=W(),note:n="Rendimientos CDT"}){return Se({type:"income",amount:a,category_id:"cdt_yield",account_id:e,date:t,note:n,is_business:0})}async function tn({goal:e,paidAmount:a,nextTargetAmount:t,date:n=W(),note:s="Pago de semestre"}){const i=e.account_id||"acc_cdt_estudio",d=Math.abs(Math.round(Number(a)||0));d>0&&await Se({type:"expense",amount:d,category_id:"other_expense",account_id:i,date:n,note:`${s} (Ciclo ${e.cycle_number||1})`,is_business:0});const m=za(e.target_date||n,Number(e.recurring_months)||6);return Nt({...e,target_amount:Math.max(0,Math.round(Number(t)||Number(e.target_amount)||0)),target_date:m,cycle_number:(Number(e.cycle_number)||1)+1})}async function da(e,a){var s;await X();let t=null;if(R?t=((s=(await O.query("SELECT * FROM transactions WHERE id = ? LIMIT 1",[e])).values)==null?void 0:s[0])||null:t=D.transactions.find(i=>i.id===e),!t)throw new Error("Movimiento no encontrado");const n={...t,type:a.type??t.type,amount:Math.abs(Math.round(Number(a.amount??t.amount)||0)),category_id:a.category_id!==void 0?a.category_id:t.category_id,account_id:a.account_id??t.account_id,to_account_id:a.to_account_id!==void 0?a.to_account_id:t.to_account_id,date:a.date??t.date,note:a.note!==void 0?String(a.note||"").trim():t.note,is_business:a.is_business!==void 0?a.is_business?1:0:t.is_business?1:0};if(n.amount<=0)throw new Error("El valor debe ser mayor a COP$0");return await _e(t,-1),R?(await O.run(`UPDATE transactions
     SET type = ?, amount = ?, category_id = ?, account_id = ?, to_account_id = ?, date = ?, note = ?, is_business = ?
     WHERE id = ?`,[n.type,n.amount,n.category_id,n.account_id,n.to_account_id,n.date,n.note,n.is_business,e]),await _e(n,1),n):(Object.assign(t,n),await _e(n,1),J(),n)}async function Mt(e){var n;await X();let a=null;if(!R){const s=D.transactions.findIndex(i=>i.id===e);if(s<0)return;a=D.transactions[s],await _e(a,-1),D.transactions.splice(s,1),J();return}a=((n=(await O.query("SELECT * FROM transactions WHERE id = ? LIMIT 1",[e])).values)==null?void 0:n[0])||null,a&&(await _e(a,-1),await O.run("DELETE FROM transactions WHERE id = ?",[e]))}async function an(e){await X();const a=e.id||`plan_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,t=e.frequency==="weekly",n=t?Math.abs(Math.round(Number(e.weekly_base??e.amount)||0)):null,s=t?Math.round(n*4.33):Math.abs(Math.round(Number(e.amount)||0)),i={id:a,name:String(e.name||"").trim(),category_id:e.category_id,type:e.type||"expense",amount:s,frequency:t?"weekly":"monthly",weekly_base:n,pay_day:t?null:e.pay_day?Number(e.pay_day):null,weekday:t?Number(e.weekday)||1:null,account_id:e.account_id||null,subscription_brand:e.subscription_brand||null,active:1,created_at:e.created_at||new Date().toISOString()};if(!R){const d=D.planned_items.findIndex(m=>m.id===a);return d>=0?D.planned_items[d]=i:D.planned_items.push(i),J(),i}return await O.run(`INSERT INTO planned_items (
      id, name, category_id, type, amount, frequency,
      weekly_base, pay_day, weekday, account_id, subscription_brand, active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      category_id = excluded.category_id,
      type = excluded.type,
      amount = excluded.amount,
      frequency = excluded.frequency,
      weekly_base = excluded.weekly_base,
      pay_day = excluded.pay_day,
      weekday = excluded.weekday,
      account_id = excluded.account_id`,[i.id,i.name,i.category_id,i.type,i.amount,i.frequency,i.weekly_base,i.pay_day,i.weekday,i.account_id,i.subscription_brand,i.created_at]),i}async function nn(e){if(await X(),!R){D.planned_items=D.planned_items.filter(a=>a.id!==e),J();return}await O.run("DELETE FROM planned_items WHERE id = ?",[e])}async function sn(){var s,i;if(await oa("filaments_seeded_v1","0")==="1")return;const a={id:"fil_blanco_ejemplo",name:"PLA+ Blanco",material:"PLA+",color_hex:"#F8FAFC",color_name:"Blanco",brand:"Ejemplo",price_per_kg:8e4,remaining_grams:1e3,created_at:new Date().toISOString()};if(!R){(!D.filaments||D.filaments.length===0)&&(D.filaments=[a]),D.settings.filaments_seeded_v1="1",J();return}const t=await O.query("SELECT COUNT(*) AS cnt FROM filaments");Number(((i=(s=t.values)==null?void 0:s[0])==null?void 0:i.cnt)||0)===0&&await O.run(`INSERT OR IGNORE INTO filaments (
        id, name, material, color_hex, color_name, brand, price_per_kg, remaining_grams, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,[a.id,a.name,a.material,a.color_hex,a.color_name,a.brand,a.price_per_kg,a.remaining_grams,a.created_at]),await O.run(`INSERT INTO settings (key, value) VALUES ('filaments_seeded_v1', '1')
     ON CONFLICT(key) DO UPDATE SET value = '1'`)}async function on(){return await X(),R?(await O.query("SELECT * FROM note_groups ORDER BY created_at ASC")).values||[]:[...D.note_groups||[]].sort((a,t)=>String(a.created_at||"").localeCompare(String(t.created_at||"")))}async function rn(e){await X();const a={id:e.id||`ngrp_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,name:String(e.name||"").trim(),color:String(e.color||"#1864EB").trim(),created_at:e.created_at||new Date().toISOString()};if(!a.name)throw new Error("Ingresa un nombre para el grupo");if(!R){D.note_groups||(D.note_groups=[]);const t=D.note_groups.findIndex(n=>n.id===a.id);return t>=0?D.note_groups[t]=a:D.note_groups.push(a),J(),a}return await O.run(`INSERT INTO note_groups (id, name, color, created_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, color = excluded.color`,[a.id,a.name,a.color,a.created_at]),a}async function cn(e){if(await X(),!R){D.note_groups=(D.note_groups||[]).filter(a=>a.id!==e);for(const a of D.notes||[])a.group_id===e&&(a.group_id=null);J();return}await O.run("UPDATE notes SET group_id = NULL WHERE group_id = ?",[e]),await O.run("DELETE FROM note_groups WHERE id = ?",[e])}async function la(){return await X(),R?(await O.query("SELECT * FROM notes ORDER BY pinned DESC, updated_at DESC")).values||[]:[...D.notes||[]].sort((a,t)=>(t.pinned?1:0)!=(a.pinned?1:0)?(t.pinned?1:0)-(a.pinned?1:0):String(t.updated_at||t.created_at||"").localeCompare(String(a.updated_at||a.created_at||"")))}async function dn(e){await X();const a=new Date().toISOString(),t={id:e.id||`note_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,title:String(e.title||"").trim()||"Nota sin título",content:String(e.content||"").trim(),group_id:e.group_id||null,reminder_at:e.reminder_enabled&&e.reminder_at?String(e.reminder_at):null,reminder_enabled:e.reminder_enabled&&e.reminder_at?1:0,pinned:e.pinned?1:0,created_at:e.created_at||a,updated_at:a};if(!R){D.notes||(D.notes=[]);const n=D.notes.findIndex(s=>s.id===t.id);return n>=0?D.notes[n]=t:D.notes.unshift(t),J(),t}return await O.run(`INSERT INTO notes (
      id, title, content, group_id, reminder_at, reminder_enabled, pinned, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      content = excluded.content,
      group_id = excluded.group_id,
      reminder_at = excluded.reminder_at,
      reminder_enabled = excluded.reminder_enabled,
      pinned = excluded.pinned,
      updated_at = excluded.updated_at`,[t.id,t.title,t.content,t.group_id,t.reminder_at,t.reminder_enabled,t.pinned,t.created_at,t.updated_at]),t}async function ln(e){if(await X(),!R){D.notes=(D.notes||[]).filter(a=>a.id!==e),J();return}await O.run("DELETE FROM notes WHERE id = ?",[e])}async function un(){return await X(),R?(await O.query("SELECT * FROM moto_logs ORDER BY created_at DESC")).values||[]:[...D.moto_logs||[]]}async function mn(e,{typeLabel:a="Mantenimiento"}={}){var _;await X();const t=e.id||`mlog_${Date.now()}_${Math.random().toString(36).slice(2,6)}`;let n=null;e.id&&(R?n=((_=(await O.query("SELECT * FROM moto_logs WHERE id = ? LIMIT 1",[e.id])).values)==null?void 0:_[0])||null:n=(D.moto_logs||[]).find(p=>p.id===e.id)||null);const s=e.cost!==null&&e.cost!==void 0&&e.cost!==""?Math.max(0,Math.round(Number(e.cost)||0)):null,i=!!e.register_expense&&Number(s)>0&&!!e.account_id,d=e.expense_date||(!e.date_unknown&&e.date?e.date:W()),m=`Mi moto · ${a}${e.notes?` — ${String(e.notes).trim().slice(0,60)}`:""}`;let u=(n==null?void 0:n.transaction_id)||null;i?u?await da(u,{type:"expense",amount:s,category_id:"transport",account_id:e.account_id,date:d,note:m}):u=(await Se({type:"expense",amount:s,category_id:"transport",account_id:e.account_id,date:d,note:m,is_business:0})).transaction.id:u&&(await Mt(u),u=null);const v={id:t,type:e.type||"otro",date:e.date_unknown?null:e.date||null,date_unknown:e.date_unknown?1:0,km:e.km_unknown||e.km===null||e.km===void 0||e.km===""?null:Math.max(0,Math.round(Number(e.km)||0)),km_unknown:e.km_unknown?1:0,notes:String(e.notes||"").trim(),workshop:String(e.workshop||"").trim(),cost:s,register_expense:i?1:0,account_id:i?e.account_id:null,expense_date:i?d:null,transaction_id:u,created_at:(n==null?void 0:n.created_at)||new Date().toISOString()};if(!R){D.moto_logs||(D.moto_logs=[]);const p=D.moto_logs.findIndex(b=>b.id===t);return p>=0?D.moto_logs[p]=v:D.moto_logs.unshift(v),J(),v}return await O.run(`INSERT INTO moto_logs (
      id, type, date, date_unknown, km, km_unknown, notes, workshop, cost,
      register_expense, account_id, expense_date, transaction_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      type = excluded.type,
      date = excluded.date,
      date_unknown = excluded.date_unknown,
      km = excluded.km,
      km_unknown = excluded.km_unknown,
      notes = excluded.notes,
      workshop = excluded.workshop,
      cost = excluded.cost,
      register_expense = excluded.register_expense,
      account_id = excluded.account_id,
      expense_date = excluded.expense_date,
      transaction_id = excluded.transaction_id`,[v.id,v.type,v.date,v.date_unknown,v.km,v.km_unknown,v.notes,v.workshop,v.cost,v.register_expense,v.account_id,v.expense_date,v.transaction_id,v.created_at]),v}async function pn(e){var t;await X();let a=null;if(R?a=((t=(await O.query("SELECT * FROM moto_logs WHERE id = ? LIMIT 1",[e])).values)==null?void 0:t[0])||null:a=(D.moto_logs||[]).find(n=>n.id===e)||null,a!=null&&a.transaction_id&&await Mt(a.transaction_id),!R){D.moto_logs=(D.moto_logs||[]).filter(n=>n.id!==e),J();return}await O.run("DELETE FROM moto_logs WHERE id = ?",[e])}async function ua(){return await X(),R?(await O.query("SELECT * FROM moto_docs ORDER BY doc_type ASC")).values||[]:[...D.moto_docs||[]]}async function bn({doc_type:e,due_date:a,notes:t=""}){await X();const n={doc_type:e,due_date:a||null,notes:String(t||"").trim(),updated_at:new Date().toISOString()};if(!R){D.moto_docs||(D.moto_docs=[]);const s=D.moto_docs.findIndex(i=>i.doc_type===e);return s>=0?D.moto_docs[s]=n:D.moto_docs.push(n),J(),n}return await O.run(`INSERT INTO moto_docs (doc_type, due_date, notes, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(doc_type) DO UPDATE SET
       due_date = excluded.due_date,
       notes = excluded.notes,
       updated_at = excluded.updated_at`,[n.doc_type,n.due_date,n.notes,n.updated_at]),n}async function yn(){await X();let e=null;try{const t=localStorage.getItem("jfinanzas_calc3d_prefs");t&&(e=JSON.parse(t))}catch{e=null}if(!R)return{app:"JFinanzas",schemaVersion:6,exportedAt:new Date().toISOString(),calc3dPrefs:e,tables:{settings:Object.entries(D.settings||{}).map(([t,n])=>({key:t,value:n})),accounts:D.accounts||[],categories:D.categories||[],planned_items:D.planned_items||[],transactions:D.transactions||[],goals:D.goals||[],products_3d:D.products_3d||[],filaments:D.filaments||[],note_groups:D.note_groups||[],notes:D.notes||[],print_quotes:D.print_quotes||[],reminders:D.reminders||[],moto_odometer:D.moto_odometer?[D.moto_odometer]:[],moto_logs:D.moto_logs||[],moto_reminders:D.moto_reminders||[],moto_docs:D.moto_docs||[]}};const a=async t=>(await O.query(`SELECT * FROM ${t}`)).values||[];return{app:"JFinanzas",schemaVersion:6,exportedAt:new Date().toISOString(),calc3dPrefs:e,tables:{settings:await a("settings"),accounts:await a("accounts"),categories:await a("categories"),planned_items:await a("planned_items"),transactions:await a("transactions"),goals:await a("goals"),products_3d:await a("products_3d"),filaments:await a("filaments"),note_groups:await a("note_groups"),notes:await a("notes"),print_quotes:await a("print_quotes"),reminders:await a("reminders"),moto_odometer:await a("moto_odometer"),moto_logs:await a("moto_logs"),moto_reminders:await a("moto_reminders"),moto_docs:await a("moto_docs")}}}async function gn(e){if(!e||e.app!=="JFinanzas"||!e.tables||typeof e.tables!="object")throw new Error("El archivo no es una copia de seguridad válida de JFinanzas");await X();const a=e.tables;if(R){const t=["transactions","planned_items","goals","products_3d","filaments","notes","note_groups","print_quotes","reminders","moto_logs","moto_reminders","moto_docs","moto_odometer","accounts","categories","settings"];for(const s of t)await O.run(`DELETE FROM ${s}`);const n=async(s,i,d)=>{if(!Array.isArray(d)||d.length===0)return;const m=i.map(()=>"?").join(", "),u=`INSERT OR REPLACE INTO ${s} (${i.join(", ")}) VALUES (${m})`;for(const v of d){const _=i.map(p=>v[p]===void 0?null:v[p]);await O.run(u,_)}};await n("settings",["key","value"],a.settings),await n("categories",["id","name","type","color","icon","is_default","sort_order"],a.categories),await St(),await n("accounts",["id","name","type","balance","color","gradient","tag","credit_limit","cut_day","pay_day","cdt_opened","cdt_term_months","cdt_rate","cdt_maturity_date","active","sort_order"],a.accounts),await n("planned_items",["id","name","category_id","type","amount","frequency","weekly_base","pay_day","weekday","account_id","subscription_brand","active","created_at"],a.planned_items),await n("transactions",["id","type","amount","category_id","account_id","to_account_id","planned_item_id","planned_period","scheduled_date","date","note","is_business","created_at"],a.transactions),await n("goals",["id","name","target_amount","saved_amount","target_date","image_key","plan_type","monthly_contribution","account_id","goal_type","recurring_months","cycle_number","created_at"],a.goals),await n("products_3d",["id","name","mode","total_grams","price_per_kg","hours","minutes","cost","min_price","sale_price","profit","created_at"],a.products_3d),await n("filaments",["id","name","material","color_hex","color_name","brand","price_per_kg","remaining_grams","created_at"],a.filaments),await n("note_groups",["id","name","color","created_at"],a.note_groups),await n("notes",["id","title","content","group_id","reminder_at","reminder_enabled","pinned","created_at","updated_at"],a.notes),await n("print_quotes",["id","mode","total_grams","price_per_kg","hours","minutes","watts","kwh_price","wear_per_hour","packaging","failure_pct","profit_pct","material_cost","total_cost","suggested_price","created_at"],a.print_quotes),await n("reminders",["id","type","title","due_date","km_target","note","completed","created_at"],a.reminders),await n("moto_odometer",["id","km","updated_date","weekly_reminder","updated_at"],a.moto_odometer),await n("moto_logs",["id","type","date","date_unknown","km","km_unknown","notes","workshop","cost","register_expense","account_id","expense_date","transaction_id","created_at"],a.moto_logs),await n("moto_reminders",["id","type","mode","interval_km","interval_days","due_date","last_notified_key","active","created_at"],a.moto_reminders),await n("moto_docs",["doc_type","due_date","notes","updated_at"],a.moto_docs),await sn()}else{const t=Ce();for(const n of a.settings||[])t.settings[n.key]=n.value;t.accounts=Array.isArray(a.accounts)?a.accounts:[],t.categories=Array.isArray(a.categories)&&a.categories.length>0?a.categories:Ze.map(n=>({...n})),t.planned_items=Array.isArray(a.planned_items)?a.planned_items:[],t.transactions=Array.isArray(a.transactions)?a.transactions:[],t.goals=Array.isArray(a.goals)?a.goals:[],t.products_3d=Array.isArray(a.products_3d)?a.products_3d:[],t.filaments=Array.isArray(a.filaments)?a.filaments:[],t.note_groups=Array.isArray(a.note_groups)?a.note_groups:[],t.notes=Array.isArray(a.notes)?a.notes:[],t.print_quotes=Array.isArray(a.print_quotes)?a.print_quotes:[],t.reminders=Array.isArray(a.reminders)?a.reminders:[],t.moto_odometer=Array.isArray(a.moto_odometer)&&a.moto_odometer[0]?a.moto_odometer[0]:t.moto_odometer,t.moto_logs=Array.isArray(a.moto_logs)?a.moto_logs:[],t.moto_reminders=Array.isArray(a.moto_reminders)?a.moto_reminders:[],t.moto_docs=Array.isArray(a.moto_docs)?a.moto_docs:[],D=t,J()}if(e.calc3dPrefs)try{localStorage.setItem("jfinanzas_calc3d_prefs",JSON.stringify(e.calc3dPrefs)),localStorage.setItem("jfinanzas_calc3d_v3_defaults","1")}catch{}}async function vn(){if(await X(),!R){D=Ce(),localStorage.clear(),J();return}await O.run("DELETE FROM transactions"),await O.run("DELETE FROM planned_items"),await O.run("DELETE FROM goals"),await O.run("DELETE FROM products_3d"),await O.run("DELETE FROM filaments"),await O.run("DELETE FROM notes"),await O.run("DELETE FROM note_groups"),await O.run("DELETE FROM print_quotes"),await O.run("DELETE FROM reminders"),await O.run("DELETE FROM moto_logs"),await O.run("DELETE FROM moto_reminders"),await O.run("DELETE FROM moto_docs"),await O.run("DELETE FROM moto_odometer"),await O.run("DELETE FROM accounts"),await O.run("DELETE FROM settings"),await St(),localStorage.clear()}var Xe;(function(e){e.Dark="DARK",e.Light="LIGHT",e.Default="DEFAULT"})(Xe||(Xe={}));var Gt;(function(e){e.None="NONE",e.Slide="SLIDE",e.Fade="FADE"})(Gt||(Gt={}));const rt=pe("StatusBar"),ma="jfinanzas_theme",pa="jfinanzas_accent",at=[{id:"blue",label:"Azul Lobo",swatch:"#1864EB"},{id:"sage",label:"Verde Salvia",swatch:"#2A7B56"},{id:"amber",label:"Dorado",swatch:"#A86B00"},{id:"purple",label:"Morado",swatch:"#6842D6"},{id:"teal",label:"Turquesa",swatch:"#0D8088"}];function ft(){return localStorage.getItem(ma)==="dark"?"dark":"light"}function ht(){const e=localStorage.getItem(pa);return at.some(a=>a.id===e)?e:"blue"}async function Ve(e,a,{persistDb:t=!0}={}){const n=e==="dark"?"dark":"light",s=at.some(m=>m.id===a)?a:"blue";if(document.documentElement.setAttribute("data-theme",n),document.documentElement.setAttribute("data-accent",s),localStorage.setItem(ma,n),localStorage.setItem(pa,s),t)try{await Fe("theme",n),await Fe("accent",s)}catch{}const i=n==="dark"?"#0B111C":"#FAF3E8",d=document.querySelector('meta[name="theme-color"]');if(d&&d.setAttribute("content",i),ce.isNativePlatform())try{await rt.setOverlaysWebView({overlay:!1}),await rt.setBackgroundColor({color:i}),await rt.setStyle({style:n==="dark"?Xe.Dark:Xe.Light})}catch{}}async function ba(){let e=ft(),a=ht();try{const t=await vt("theme",null),n=await vt("accent",null);(t==="light"||t==="dark")&&(e=t),at.some(s=>s.id===n)&&(a=n)}catch{}return Ve(e,a,{persistDb:!1})}let ye=null;async function fn(){if(ye!==null)return ye;try{const e=await fetch("./logos/manifest.json");if(e.ok)return ye=await e.json(),ye}catch{}return ye={},ye}function ya(e){if(!ye||!e)return null;const a=String(e).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");return ye[a]||null}function ct(e,{bg:a="#1864EB",fg:t="#FFFFFF",shortLabel:n="",size:s=36}={}){const i=ya(e);if(i)return`<span class="brand-badge brand-badge--img" style="width:${s}px;height:${s}px;"><img src="${i}" alt="${e}" /></span>`;const d=n||e.trim().slice(0,2).toUpperCase();return`<span class="brand-badge" style="width:${s}px;height:${s}px;background:${a};color:${t};">${d}</span>`}var Rt;(function(e){e[e.Sunday=1]="Sunday",e[e.Monday=2]="Monday",e[e.Tuesday=3]="Tuesday",e[e.Wednesday=4]="Wednesday",e[e.Thursday=5]="Thursday",e[e.Friday=6]="Friday",e[e.Saturday=7]="Saturday"})(Rt||(Rt={}));const Ee=pe("LocalNotifications",{web:()=>Ie(()=>import("./web-ByqD1AA9.js"),[],import.meta.url).then(e=>new e.LocalNotificationsWeb)}),hn={soat:70100,tecnomecanica:70200};function ve(e,a,t=19e3){let n=0;const s=String(e||"");for(let i=0;i<s.length;i++)n=(n*31+s.charCodeAt(i))%t;return a+n}function _n(e){if(!e)return null;const a=String(e).trim(),[t,n="09:00"]=a.split("T"),[s,i,d]=String(t).split("-").map(Number),[m,u]=String(n).split(":").map(Number);if(!s||!i||!d)return null;const v=new Date(s,i-1,d,Number.isFinite(m)?m:9,Number.isFinite(u)?u:0,0,0);return v.getTime()<=Date.now()?null:v}function fe(e){if(!e)return null;const[a,t,n]=String(e).split("-").map(Number);if(!a||!t||!n)return null;const s=new Date(a,t-1,n,9,0,0,0);return s.getTime()<=Date.now()?null:s}async function En(){if(!ce.isNativePlatform())return"granted";try{return(await Ee.checkPermissions()).display||"prompt"}catch{return"denied"}}async function Dt(){if(!ce.isNativePlatform())return!0;try{return(await Ee.checkPermissions()).display==="granted"?!0:(await Ee.requestPermissions()).display==="granted"}catch{return!1}}async function $n(){return ce.isNativePlatform()?await Dt()?(await Ee.schedule({notifications:[{id:99001,title:"JFinanzas · Notificaciones activas",body:"Si ves este aviso, tu Xiaomi ya permite recordatorios locales de pagos, CDT y Notas.",schedule:{at:new Date(Date.now()+2500)}}]}),!0):!1:!0}async function wn({plannedItems:e=[],accounts:a=[],notes:t=[],motoDocs:n=[]}){if(!ce.isNativePlatform())return{scheduled:0,granted:!0};if(!await Dt())return{scheduled:0,granted:!1};try{const d=((await Ee.getPending()).notifications||[]).filter(l=>Number(l.id)>=1e4&&Number(l.id)<9e4).map(l=>({id:l.id}));d.length>0&&await Ee.cancel({notifications:d});const m=[],u=new Set,v=l=>{u.has(l.id)||(u.add(l.id),m.push(l))},_=new Date,p=[{year:_.getFullYear(),month:_.getMonth()},je(_.getFullYear(),_.getMonth(),1)];for(const l of e)if(l.active!==0){if(l.frequency==="weekly"){const h=Math.round(Number(l.weekly_base)||Number(l.amount)/4.33),w=Number(l.weekday)||1;for(const q of p){const g=xt(q.year,q.month,w);for(const A of g){const k=me(q.year,q.month,A),r=ae(k,-1),N=fe(r);N&&v({id:ve(`w_pre_${l.id}_${k}`,1e4),title:`Mañana: ${l.name}`,body:`Pago semanal planeado de ${C(h)} (${ne(k)}).`,schedule:{at:N}});const T=fe(k);T&&v({id:ve(`w_day_${l.id}_${k}`,2e4),title:`Hoy: ${l.name}`,body:`Recuerda marcar tu pago semanal de ${C(h)}.`,schedule:{at:T}})}}continue}if(l.pay_day)for(const h of p){const w=Lt(h.year,h.month,Number(l.pay_day)),q=me(h.year,h.month,w),g=ae(q,-1),A=l.type==="income",k=fe(g);k&&v({id:ve(`m_pre_${l.id}_${q}`,1e4),title:A?`Mañana recibes: ${l.name}`:`Mañana vence: ${l.name}`,body:`${C(l.amount)} programado para el ${ne(q)}.`,schedule:{at:k}});const r=fe(q);r&&v({id:ve(`m_day_${l.id}_${q}`,2e4),title:A?`Hoy: ${l.name}`:`Hoy vence: ${l.name}`,body:A?`Abre JFinanzas y pulsa "Marcar como recibido" (${C(l.amount)}).`:`Recuerda pagar ${l.name} (${C(l.amount)}) y marcarlo como pagado.`,schedule:{at:r}})}}for(const l of a){if(l.type!=="cdt"||!l.cdt_maturity_date)continue;const h=l.cdt_maturity_date,w=ae(h,-1),q=fe(w);q&&v({id:ve(`cdt_pre_${l.id}_${h}`,3e4),title:`Mañana vence ${l.name}`,body:`Tu ${l.name} vence el ${ne(h)}. Prepara el aporte y los rendimientos.`,schedule:{at:q}});const g=fe(h);g&&v({id:ve(`cdt_day_${l.id}_${h}`,4e4),title:`Hoy vence ${l.name}`,body:`Renueva tu ${l.name}, registra el aporte como transferencia y los rendimientos aparte del salario.`,schedule:{at:g}})}for(const l of n||[]){if(!l.due_date)continue;const h=hn[l.doc_type]||70300,w=l.doc_type==="soat"?"SOAT":"Tecnomecánica",q=ne(l.due_date),g=[{daysBefore:30,id:h+1,title:`${w} vence en 30 días`,body:`Tu ${w} vence el ${q}. Planea la renovación con tiempo.`},{daysBefore:7,id:h+2,title:`${w} vence en 7 días`,body:`Faltan 7 días para el vencimiento de tu ${w} (${q}).`},{daysBefore:0,id:h+3,title:`${w} vence HOY`,body:`Hoy (${q}) vence tu ${w}.`}];for(const A of g){const k=ae(l.due_date,-A.daysBefore),r=fe(k);r&&v({id:A.id,title:A.title,body:A.body,schedule:{at:r}})}}for(const l of t||[]){if(!l.reminder_enabled||!l.reminder_at)continue;const h=_n(l.reminder_at);h&&v({id:ve(`note_${l.id}_${l.reminder_at}`,8e4,9e3),title:`Nota · ${l.title||"Recordatorio"}`,body:(l.content||"Tienes un recordatorio en JFinanzas.").slice(0,140),schedule:{at:h}})}const b=m.filter(l=>{var h;return(h=l.schedule)==null?void 0:h.at}).sort((l,h)=>l.schedule.at.getTime()-h.schedule.at.getTime()).slice(0,48),y=[...m.filter(l=>{var h;return!((h=l.schedule)!=null&&h.at)}),...b];return y.length>0&&await Ee.schedule({notifications:y}),{scheduled:y.length,granted:!0}}catch{return{scheduled:0,granted:!1}}}/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Tn=[["path",{d:"M8 3 4 7l4 4"}],["path",{d:"M4 7h16"}],["path",{d:"m16 21 4-4-4-4"}],["path",{d:"M20 17H4"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const kn=[["rect",{width:"20",height:"12",x:"2",y:"6",rx:"2"}],["circle",{cx:"12",cy:"12",r:"2"}],["path",{d:"M6 12h.01M18 12h.01"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xn=[["path",{d:"M10.268 21a2 2 0 0 0 3.464 0"}],["path",{d:"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ln=[["circle",{cx:"18.5",cy:"17.5",r:"3.5"}],["circle",{cx:"5.5",cy:"17.5",r:"3.5"}],["circle",{cx:"15",cy:"5",r:"1"}],["path",{d:"M12 17.5V14l-3-3 4-3 2 3h2"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Sn=[["path",{d:"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"}],["path",{d:"m3.3 7 8.7 5 8.7-5"}],["path",{d:"M12 22V12"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const An=[["rect",{width:"16",height:"20",x:"4",y:"2",rx:"2"}],["line",{x1:"8",x2:"16",y1:"6",y2:"6"}],["line",{x1:"16",x2:"16",y1:"14",y2:"18"}],["path",{d:"M16 10h.01"}],["path",{d:"M12 10h.01"}],["path",{d:"M8 10h.01"}],["path",{d:"M12 14h.01"}],["path",{d:"M8 14h.01"}],["path",{d:"M12 18h.01"}],["path",{d:"M8 18h.01"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Nn=[["path",{d:"M8 2v4"}],["path",{d:"M16 2v4"}],["rect",{width:"18",height:"18",x:"3",y:"4",rx:"2"}],["path",{d:"M3 10h18"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Mn=[["path",{d:"M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"}],["path",{d:"M21.21 15.89A10 10 0 1 1 8 2.83"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Dn=[["path",{d:"M20 6 9 17l-5-5"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const qn=[["path",{d:"m6 9 6 6 6-6"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Pn=[["path",{d:"m15 18-6-6 6-6"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Cn=[["path",{d:"m9 18 6-6-6-6"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Fn=[["path",{d:"m18 15-6-6-6 6"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const On=[["circle",{cx:"12",cy:"12",r:"10"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Bn=[["circle",{cx:"12",cy:"12",r:"10"}],["polyline",{points:"12 6 12 12 16 14"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const jn=[["rect",{width:"20",height:"14",x:"2",y:"5",rx:"2"}],["line",{x1:"2",x2:"22",y1:"10",y2:"10"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const In=[["path",{d:"M12 15V3"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{d:"m7 10 5 5 5-5"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const zn=[["path",{d:"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Un=[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Hn=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M12 16v-4"}],["path",{d:"M12 8h.01"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Gn=[["path",{d:"M10 18v-7"}],["path",{d:"M11.12 2.198a2 2 0 0 1 1.76.006l7.866 3.847c.476.233.31.949-.22.949H3.474c-.53 0-.695-.716-.22-.949z"}],["path",{d:"M14 18v-7"}],["path",{d:"M18 18v-7"}],["path",{d:"M3 22h18"}],["path",{d:"M6 18v-7"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Rn=[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Vn=[["path",{d:"M3 12h.01"}],["path",{d:"M3 18h.01"}],["path",{d:"M3 6h.01"}],["path",{d:"M8 12h13"}],["path",{d:"M8 18h13"}],["path",{d:"M8 6h13"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Xn=[["path",{d:"M5 12h14"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Wn=[["path",{d:"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Yn=[["path",{d:"M12 17v5"}],["path",{d:"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Jn=[["path",{d:"M5 12h14"}],["path",{d:"M12 5v14"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Kn=[["path",{d:"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"}],["circle",{cx:"12",cy:"12",r:"3"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Qn=[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"}],["path",{d:"M12 8v4"}],["path",{d:"M12 16h.01"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Zn=[["path",{d:"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"}],["path",{d:"M20 3v4"}],["path",{d:"M22 5h-4"}],["path",{d:"M4 17v2"}],["path",{d:"M5 18H3"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const es=[["path",{d:"M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"}],["path",{d:"M15 3v4a2 2 0 0 0 2 2h4"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ts=[["circle",{cx:"12",cy:"12",r:"4"}],["path",{d:"M12 2v2"}],["path",{d:"M12 20v2"}],["path",{d:"m4.93 4.93 1.41 1.41"}],["path",{d:"m17.66 17.66 1.41 1.41"}],["path",{d:"M2 12h2"}],["path",{d:"M20 12h2"}],["path",{d:"m6.34 17.66-1.41 1.41"}],["path",{d:"m19.07 4.93-1.41 1.41"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const as=[["circle",{cx:"12",cy:"12",r:"10"}],["circle",{cx:"12",cy:"12",r:"6"}],["circle",{cx:"12",cy:"12",r:"2"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ns=[["path",{d:"M3 6h18"}],["path",{d:"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"}],["path",{d:"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"}],["line",{x1:"10",x2:"10",y1:"11",y2:"17"}],["line",{x1:"14",x2:"14",y1:"11",y2:"17"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ss=[["path",{d:"M16 7h6v6"}],["path",{d:"m22 7-8.5 8.5-5-5L2 17"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const is=[["path",{d:"m17 2-5 5-5-5"}],["rect",{width:"20",height:"15",x:"2",y:"7",rx:"2"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const os=[["path",{d:"M12 3v12"}],["path",{d:"m17 8-5-5-5 5"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const rs=[["path",{d:"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"}],["path",{d:"M7 2v20"}],["path",{d:"M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const cs=[["path",{d:"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"}],["path",{d:"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ds=[["path",{d:"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ls=[["path",{d:"M18 6 6 18"}],["path",{d:"m6 6 12 12"}]];/**
 * @license lucide v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const us=[["path",{d:"M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"}]],ms={wallet:cs,target:as,movements:Tn,box:Sn,calculator:An,settings:Kn,calendar:Nn,list:Vn,pie:Mn,plus:Jn,minus:Xn,"chevron-right":Cn,"chevron-left":Pn,check:Dn,alert:On,home:Un,tv:is,bike:Ln,utensils:rs,zap:us,banknote:kn,"credit-card":jn,landmark:Gn,"shield-alert":Qn,bell:xn,download:In,upload:os,trash:ns,sun:ts,moon:Wn,sparkles:Zn,wrench:ds,x:ls,info:Hn,trending:ss,layers:Rn,clock:Bn,note:es,folder:zn,"chevron-down":qn,"chevron-up":Fn,pin:Yn};function x(e,{size:a=20,strokeWidth:t=2,className:n=""}={}){const s=ms[e];if(!s)return"";const i=s.map(([d,m])=>{const u=Object.entries(m).map(([v,_])=>`${v}="${String(_).replace(/"/g,"&quot;")}"`).join(" ");return`<${d} ${u}></${d}>`}).join("");return`<svg xmlns="http://www.w3.org/2000/svg" width="${a}" height="${a}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round" class="lucide-icon ${n}" aria-hidden="true">${i}</svg>`}let dt=null;function U(e,a=2600){const t=document.getElementById("toast-root");t&&(t.innerHTML=`<div class="toast">${e}</div>`,dt&&clearTimeout(dt),dt=setTimeout(()=>{t.innerHTML=""},a))}const Vt=[{id:"netflix",name:"Netflix",bg:"#E50914",fg:"#FFFFFF",short:"N"},{id:"gemini-pro",name:"Gemini Pro",bg:"#1A73E8",fg:"#FFFFFF",short:"G"},{id:"spotify",name:"Spotify",bg:"#1DB954",fg:"#091E0F",short:"SP"},{id:"disney",name:"Disney+",bg:"#113CCF",fg:"#FFFFFF",short:"D+"},{id:"youtube",name:"YouTube",bg:"#FF0000",fg:"#FFFFFF",short:"YT"},{id:"prime",name:"Prime Video",bg:"#00A8E1",fg:"#FFFFFF",short:"PV"},{id:"icloud",name:"Google One",bg:"#4285F4",fg:"#FFFFFF",short:"1"},{id:"gym",name:"Gimnasio",bg:"#F59E0B",fg:"#1F1A15",short:"GYM"}],Xt=[{id:"gas",name:"Gas",bg:"#12919B",fg:"#FFFFFF",short:"GAS"},{id:"energia",name:"Energía",bg:"#0E7490",fg:"#FFFFFF",short:"LUZ"},{id:"agua",name:"Agua",bg:"#0284C7",fg:"#FFFFFF",short:"H2O"},{id:"internet",name:"Internet",bg:"#0F766E",fg:"#FFFFFF",short:"NET"},{id:"plan-movil",name:"Plan móvil",bg:"#0D9488",fg:"#FFFFFF",short:"MOV"},{id:"administracion",name:"Admin",bg:"#155E75",fg:"#FFFFFF",short:"ADM"}],ga=[{id:1,short:"Lun",name:"Lunes"},{id:2,short:"Mar",name:"Martes"},{id:3,short:"Mié",name:"Miércoles"},{id:4,short:"Jue",name:"Jueves"},{id:5,short:"Vie",name:"Viernes"},{id:6,short:"Sáb",name:"Sábado"},{id:7,short:"Dom",name:"Domingo"}],ps=[{key:"estudio",label:"Estudio",src:"./assets/goals/estudio.jpg"},{key:"emergencias",label:"Emergencias",src:"./assets/goals/emergencias.jpg"},{key:"apartamento",label:"Apartamento",src:"./assets/goals/apartamento.jpg"},{key:"ahorro",label:"Ahorro",src:"./assets/goals/ahorro.jpg"},{key:"moto",label:"Moto",src:"./assets/goals/moto.jpg"},{key:"viaje",label:"Viaje",src:"./assets/goals/viaje.jpg"}],bs=[{step:1,key:"salary",label:"Salario",color:"#2E8B57",icon:"banknote"},{step:2,key:"rent",label:"Alquiler",color:"#9B6B1E",icon:"home"},{step:3,key:"subs",label:"Suscrip.",color:"#7B4FD4",icon:"tv"},{step:4,key:"transport",label:"Moto",color:"#2B60C9",icon:"bike"},{step:5,key:"food",label:"Comida",color:"#DC6A26",icon:"utensils"},{step:6,key:"services",label:"Servicios",color:"#12919B",icon:"zap"}];function ys(){return{step:1,salary:0,salaryDay:30,rentAmount:0,rentDay:5,subscriptions:[],motoAmount:0,motoFrequency:"weekly",motoWeekday:1,motoDay:null,foodAmount:0,foodDay:null,services:[],nequiBalance:0,bancolombiaBalance:0,efectivoBalance:0,cdtNegOpened:!1,cdtNegAmount:0,cdtNegRate:"",cdtNegMaturityDate:"",cdtEstOpened:!1,cdtEstAmount:0,cdtEstRate:"",cdtEstMaturityDate:"",tcLimit:0,tcAvailable:0,tcCutDay:15,tcPayDay:30,goalName:"Meta de ahorro",goalAmount:0,goalMonths:12,goalImage:"ahorro",studyEnabled:!0,studyName:"Semestre Estudio",studyAmount:0,studyImage:"ahorro",selectedPlan:"balanced",julifor3dEstimate:"",modal:null}}function Me(e){const a=Number(e.motoAmount)||0;return a<=0?0:e.motoFrequency==="weekly"?Math.round(a*4.33):a}function He(e){const a=Number(e.tcLimit)||0,t=Number(e.tcAvailable)||0;return a<=0&&t<=0?0:Math.max(0,a-t)}function lt(e){const a=Number(e.tcLimit)||0;return(Number(e.tcAvailable)||0)>a}function ke(e){const a=e.subscriptions.reduce((m,u)=>m+(Number(u.amount)||0),0),t=Me(e),n=e.services.reduce((m,u)=>m+(Number(u.amount)||0),0),s=(Number(e.rentAmount)||0)+a+t+(Number(e.foodAmount)||0)+n,i=(Number(e.salary)||0)-s,d=Math.max(0,i);return{rent:Number(e.rentAmount)||0,subs:a,transport:t,food:Number(e.foodAmount)||0,services:n,totalExpenses:s,remaining:i,available:d}}function Wt(e){return e<=0?"#94A3B8":e<3e6?"#2B60C9":e<8e6?"#12919B":e<15e6?"#2E8B57":"#B87400"}function gs(e){var a;return((a=ga.find(t=>t.id===e))==null?void 0:a.name)||"Lunes"}function ut(e,{optional:a=!1,dataAttr:t="data-pick-day"}={}){let n="";for(let s=1;s<=31;s++)n+=`<button type="button" class="day-pill ${e===s?"is-selected":""}" ${t}="${s}">${s}</button>`;return a&&(n+=`<button type="button" class="day-pill day-pill--none ${e===null?"is-selected":""}" ${t}="none">Sin fecha fija</button>`),`<div class="day-picker-grid">${n}</div>`}function Ge(e){const a=ke(e),t={salary:e.salary,rent:a.rent,subs:a.subs,transport:a.transport,food:a.food,services:a.services},n=bs.map(p=>{const b=t[p.key],$=e.step===p.step,y=e.step>p.step&&b>0,l=$||y?`background:${p.color};`:"";return`
      <div class="ob-icon-node ${$?"is-active":""} ${y?"is-done":""}">
        <div class="ob-icon-circle" style="${l}">${x(p.icon,{size:16})}</div>
        <span class="ob-icon-val">${y||p.step===1&&b>0?yt(b):p.label}</span>
      </div>
    `}).join(""),s=62,i=2*Math.PI*s,d=Math.max(1,e.salary||1),m=[{val:a.rent,color:"#9B6B1E"},{val:a.subs,color:"#7B4FD4"},{val:a.transport,color:"#2B60C9"},{val:a.food,color:"#DC6A26"},{val:a.services,color:"#12919B"}];let u=0;const v=m.filter(p=>p.val>0).map(p=>{const b=Math.min(1,p.val/d),$=Math.min(Math.max(0,i-u),b*i),y=`<circle cx="76" cy="76" r="${s}" fill="none" stroke="${p.color}" stroke-width="14" stroke-dasharray="${$} ${i}" stroke-dashoffset="${-u}" />`;return u+=$,y}).join(""),_=a.remaining<0?"var(--danger)":"var(--text-primary)";return`
    <div class="ob-icons-row">${n}</div>
    <div class="ob-rem-ring-wrap">
      <svg class="ob-rem-svg" viewBox="0 0 152 152">
        <circle cx="76" cy="76" r="${s}" fill="none" stroke="var(--ring-track)" stroke-width="14" />
        <g id="ob-live-ring-segments">${v}</g>
      </svg>
      <div class="ob-rem-center">
        <div class="ob-rem-amount" id="ob-live-remaining" style="color:${_};">${C(a.remaining)}</div>
        <div class="ob-rem-label">${a.remaining<0?"excedido":"restante"}</div>
      </div>
    </div>
  `}function mt(e,a){const t=ke(a),n=62,s=2*Math.PI*n,i=Math.max(1,a.salary||1),d=[{val:t.rent,color:"#9B6B1E"},{val:t.subs,color:"#7B4FD4"},{val:t.transport,color:"#2B60C9"},{val:t.food,color:"#DC6A26"},{val:t.services,color:"#12919B"}];let m=0;const u=d.filter(p=>p.val>0).map(p=>{const b=Math.min(1,p.val/i),$=Math.min(Math.max(0,s-m),b*s),y=`<circle cx="76" cy="76" r="${n}" fill="none" stroke="${p.color}" stroke-width="14" stroke-dasharray="${$} ${s}" stroke-dashoffset="${-m}" />`;return m+=$,y}).join(""),v=e.querySelector("#ob-live-ring-segments"),_=e.querySelector("#ob-live-remaining");v&&(v.innerHTML=u),_&&(_.textContent=C(t.remaining),_.style.color=t.remaining<0?"var(--danger)":"var(--text-primary)")}function pt(e){const{available:a}=ke(e),t=Number(e.goalAmount)||0,n=String(e.julifor3dEstimate||"").trim(),s=n!==""?G(n):null,i=(v,_,p,b,{requiresEstimate:$=!1}={})=>{if($&&(s===null||s<=0))return{id:v,name:_,tag:p,monthly:null,monthsNeeded:null,etaLabel:null,meetsDeadline:!1,emptyEstimate:!0};const y=Math.max(0,Math.round(b)),l=t>0&&y>0?Math.ceil(t/y):null,h=l?we(l):null,w=l!==null&&l<=e.goalMonths;return{id:v,name:_,tag:p,monthly:y,monthsNeeded:l,etaLabel:h?h.label:null,etaIso:h?h.iso:null,meetsDeadline:w,emptyEstimate:!1}},d=Math.round(a*.5),m=Math.round(a*.75),u=Math.round(a*.95);return{available:a,j3dExtra:s,plans:[i("relaxed","Relajado","50% disponible",d),i("balanced","Equilibrado","75% disponible",m),i("intensive","Intensivo","95% disponible",u)]}}function vs(e,{onCompleted:a}){const t=ys();let n=!1;const s=()=>{n=!0;const g=e.querySelector("#ob-salary-circle"),A=e.querySelector("#ob-splash-layer");g&&(g.setAttribute("stroke","#2E8B57"),g.setAttribute("stroke-dashoffset","0")),setTimeout(()=>{A==null||A.classList.add("is-bursting")},300),setTimeout(()=>{n=!1,t.step=2,w()},900)},i=()=>{const g=t.salary>0,A=96,k=2*Math.PI*A,r=Array.from({length:12},(N,T)=>{const P=T/12*Math.PI*2,L=108+T%3*18,E=`${Math.round(Math.cos(P)*L)}px`,M=`${Math.round(Math.sin(P)*L)}px`;return`<span class="ob-splash-drop" style="--dx:${E};--dy:${M};"></span>`}).join("");return`
      <div class="ob-step-anim" style="--active-cat-color:#2E8B57;">
        <div class="ob-emoji" aria-hidden="true">💵</div>
        <h1 class="ob-title">Para empezar, ingresa tu salario</h1>
        <p class="ob-subtitle">Podrás cambiar este importe y el día de pago más tarde</p>

        <div class="ob-salary-ring-box">
          <svg class="ob-salary-svg" viewBox="0 0 224 224">
            <circle cx="112" cy="112" r="${A}" fill="none" stroke="var(--ring-track)" stroke-width="18" />
            <circle
              id="ob-salary-circle"
              class="ob-salary-progress"
              cx="112" cy="112" r="${A}"
              fill="none"
              stroke="var(--ring-track)"
              stroke-width="18"
              stroke-linecap="round"
              stroke-dasharray="${k}"
              stroke-dashoffset="${k}"
            />
          </svg>
          <div class="ob-salary-center">
            <div id="ob-salary-ring-text" class="ob-money-display ${g?"ob-money-display--green":"ob-money-display--pale"}">
              ${C(t.salary)}
            </div>
            <div style="font-size:0.74rem;color:var(--text-muted);font-weight:700;margin-top:4px;">Salario mensual</div>
          </div>
          <div id="ob-splash-layer" class="ob-splash-layer">
            <div class="ob-splash-ring-pulse"></div>
            ${r}
          </div>
        </div>

        <div class="ob-expense-card" style="text-align:center;">
          <div style="font-size:0.8rem;font-weight:700;color:var(--text-secondary);">Monto mensual</div>
          <div class="ob-money-input-wrap">
            <span id="ob-salary-prefix" class="ob-money-prefix ${g?"":"ob-money-prefix--pale"}" style="color:${g?"#2E8B57":""};">COP$</span>
            <input
              id="ob-salary-input"
              class="ob-money-input ${g?"":"ob-money-input--pale"}"
              style="color:${g?"#2E8B57":""};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${g?H(t.salary):""}"
            />
          </div>
          <button type="button" class="ob-modal-chip" data-open-modal="salary-day">
            ${x("calendar",{size:14})} Día de pago: Día ${t.salaryDay}
          </button>
        </div>
      </div>
    `},d=()=>{const g=t.rentAmount>0;return`
      <div class="ob-step-anim" style="--active-cat-color:#9B6B1E;">
        ${Ge(t)}
        <div class="ob-expense-card" style="text-align:center;">
          <div class="ob-expense-head" style="text-align:left;">
            <div class="ob-expense-badge" style="background:#9B6B1E;">${x("home",{size:22})}</div>
            <div>
              <div style="font-size:1.05rem;font-weight:900;">Alquiler</div>
              <div style="font-size:0.78rem;color:var(--text-muted);">Monto mensual</div>
            </div>
          </div>

          <div class="ob-money-input-wrap">
            <span id="ob-cat-prefix" class="ob-money-prefix ${g?"":"ob-money-prefix--pale"}" style="color:${g?"#9B6B1E":""};">COP$</span>
            <input
              id="ob-rent-input"
              class="ob-money-input ${g?"":"ob-money-input--pale"}"
              style="color:${g?"#9B6B1E":""};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${g?H(t.rentAmount):""}"
            />
          </div>

          <button type="button" class="ob-modal-chip" data-open-modal="rent-day">
            ${x("calendar",{size:14})} Día de pago: Día ${t.rentDay}
          </button>
        </div>
      </div>
    `},m=({color:g,iconName:A,title:k,subtitle:r,catalog:N,items:T,addBtnLabel:P,kind:L})=>{const E=T.reduce((c,f)=>c+(Number(f.amount)||0),0),M=N.map(c=>{const f=T.find(S=>S.id===c.id);return`
          <button type="button" class="catalog-tile ${f?"is-added":""}" data-cat-pick="${c.id}" data-cat-kind="${L}">
            ${ct(c.name,{bg:c.bg,fg:c.fg,shortLabel:c.short,size:42})}
            <span class="catalog-tile__name">${c.name}</span>
            ${f?`<span class="catalog-tile__val">${yt(f.amount)} · Día ${f.day}</span>`:""}
          </button>
        `}).join(""),o=T.filter(c=>!N.some(f=>f.id===c.id)).map(c=>`
        <button type="button" class="catalog-tile is-added" data-cat-pick="${c.id}" data-cat-kind="${L}">
          ${ct(c.name,{bg:g,fg:"#FFFFFF",shortLabel:c.name.slice(0,2).toUpperCase(),size:42})}
          <span class="catalog-tile__name">${c.name}</span>
          <span class="catalog-tile__val">${yt(c.amount)} · Día ${c.day}</span>
        </button>
      `).join("");return`
      <div class="ob-step-anim" style="--active-cat-color:${g};">
        ${Ge(t)}
        <div class="ob-expense-card">
          <div class="ob-expense-head">
            <div class="ob-expense-badge" style="background:${g};">${x(A,{size:22})}</div>
            <div style="flex:1;">
              <div style="font-size:1.05rem;font-weight:900;">${k}</div>
              <div style="font-size:0.78rem;color:var(--text-muted);">${r}</div>
            </div>
            <div style="font-weight:900;font-size:0.92rem;color:${E>0?g:"var(--text-muted)"};">
              ${C(E)}
            </div>
          </div>

          <div class="catalog-grid">
            ${M}
            ${o}
            <button type="button" class="catalog-tile" data-cat-add-custom="${L}">
              <span class="brand-badge" style="width:42px;height:42px;background:var(--surface-elevated);color:${g};border:1.5px dashed ${g};">+</span>
              <span class="catalog-tile__name">${P}</span>
            </button>
          </div>
        </div>
      </div>
    `},u=()=>{const g=t.motoAmount>0,A=Me(t),k=t.motoFrequency==="weekly"?`Semanal · Cada ${gs(t.motoWeekday)} (× 4,33 = ${C(A)}/mes)`:`Mensual · ${t.motoDay?`Día ${t.motoDay}`:"Sin fecha fija"} (sin multiplicar)`;return`
      <div class="ob-step-anim" style="--active-cat-color:#2B60C9;">
        ${Ge(t)}
        <div class="ob-expense-card" style="text-align:center;">
          <div class="ob-expense-head" style="text-align:left;">
            <div class="ob-expense-badge" style="background:#2B60C9;">${x("bike",{size:22})}</div>
            <div>
              <div style="font-size:1.05rem;font-weight:900;">Transporte (moto)</div>
              <div style="font-size:0.78rem;color:var(--text-muted);">Primero ingresa el valor; luego elegirás si es semanal o mensual</div>
            </div>
          </div>

          <div class="ob-money-input-wrap">
            <span id="ob-moto-prefix" class="ob-money-prefix ${g?"":"ob-money-prefix--pale"}" style="color:${g?"#2B60C9":""};">COP$</span>
            <input
              id="ob-moto-input"
              class="ob-money-input ${g?"":"ob-money-input--pale"}"
              style="color:${g?"#2B60C9":""};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${g?H(t.motoAmount):""}"
            />
          </div>

          <div class="kpi-box" style="text-align:center;margin-bottom:8px;">
            <div class="kpi-box__label" id="ob-moto-calc-label">
              ${t.motoFrequency==="weekly"?"Proyección mensual (valor × 4,33)":"Monto mensual (sin multiplicar)"}
            </div>
            <div class="kpi-box__value" id="ob-moto-monthly" style="color:#2B60C9;">${C(A)}</div>
          </div>

          <button type="button" class="ob-modal-chip" data-open-modal="moto-freq">
            ${x("calendar",{size:14})} ${k}
          </button>
        </div>
      </div>
    `},v=()=>{const g=t.foodAmount>0;return`
      <div class="ob-step-anim" style="--active-cat-color:#DC6A26;">
        ${Ge(t)}
        <div class="ob-expense-card" style="text-align:center;">
          <div class="ob-expense-head" style="text-align:left;">
            <div class="ob-expense-badge" style="background:#DC6A26;">${x("utensils",{size:22})}</div>
            <div>
              <div style="font-size:1.05rem;font-weight:900;">Alimentación</div>
              <div style="font-size:0.78rem;color:var(--text-muted);">Monto mensual (fecha opcional)</div>
            </div>
          </div>

          <div class="ob-money-input-wrap">
            <span id="ob-food-prefix" class="ob-money-prefix ${g?"":"ob-money-prefix--pale"}" style="color:${g?"#DC6A26":""};">COP$</span>
            <input
              id="ob-food-input"
              class="ob-money-input ${g?"":"ob-money-input--pale"}"
              style="color:${g?"#DC6A26":""};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${g?H(t.foodAmount):""}"
            />
          </div>

          <button type="button" class="ob-modal-chip" data-open-modal="food-day">
            ${x("calendar",{size:14})} ${t.foodDay?`Día ${t.foodDay}`:"Sin fecha fija (opcional)"}
          </button>
        </div>
      </div>
    `},_=()=>{const g=He(t),A=lt(t),k=(t.cdtNegOpened&&Number(t.cdtNegAmount)||0)+(t.cdtEstOpened&&Number(t.cdtEstAmount)||0),r=(Number(t.nequiBalance)||0)+(Number(t.bancolombiaBalance)||0)+(Number(t.efectivoBalance)||0),N=r+k-g;return`
      <div class="ob-step-anim">
        <h1 class="ob-title">Saldos iniciales</h1>
        <p class="ob-subtitle">Ingresa el saldo actual de tus cuentas para empezar.</p>

        <div class="kpi-box" style="text-align:center;margin-bottom:12px;">
          <div class="kpi-box__label">Patrimonio inicial calculado</div>
          <div class="kpi-box__value" id="ob-net-worth-live" style="font-size:1.35rem;color:var(--accent-text);">${C(N)}</div>
          <div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px;">
            Disponible (sin CDT): <strong>${C(r-g)}</strong> · Inmovilizado CDT: <strong>${C(k)}</strong>
          </div>
        </div>

        <div class="card">
          <div class="field">
            <label>Nequi (COP$)</label>
            <input class="input" type="text" inputmode="numeric" data-bal="nequiBalance" placeholder="0" value="${t.nequiBalance?H(t.nequiBalance):""}" />
          </div>
          <div class="field">
            <label>Bancolombia (COP$)</label>
            <input class="input" type="text" inputmode="numeric" data-bal="bancolombiaBalance" placeholder="0" value="${t.bancolombiaBalance?H(t.bancolombiaBalance):""}" />
          </div>
          <div class="field" style="margin-bottom:0;">
            <label>Efectivo (COP$)</label>
            <input class="input" type="text" inputmode="numeric" data-bal="efectivoBalance" placeholder="0" value="${t.efectivoBalance?H(t.efectivoBalance):""}" />
          </div>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <div>
              <div style="font-weight:800;font-size:0.95rem;">CDT de ahorro (30 días)</div>
              <div style="font-size:0.74rem;color:var(--text-muted);">Inversión Virtual · Desde COP$500.000</div>
            </div>
            <button type="button" class="btn btn--soft btn--sm" data-toggle-cdt="neg">
              ${t.cdtNegOpened?"Ya lo tengo":"Aún no lo abro"}
            </button>
          </div>
          ${t.cdtNegOpened?`
            <div class="field">
              <label>Monto actual CDT Negocio (COP$)</label>
              <input class="input" type="text" inputmode="numeric" data-bal="cdtNegAmount" placeholder="0" value="${t.cdtNegAmount?H(t.cdtNegAmount):""}" />
            </div>
            <div class="field-grid">
              <div class="field" style="margin-bottom:0;">
                <label>Tasa % E.A. (opcional)</label>
                <input class="input" type="number" inputmode="decimal" step="0.01" data-text="cdtNegRate" placeholder="Ver en app" value="${t.cdtNegRate}" />
              </div>
              <div class="field" style="margin-bottom:0;">
                <label>Vencimiento real</label>
                <input class="input" type="date" data-text="cdtNegMaturityDate" value="${t.cdtNegMaturityDate||ae(W(),30)}" />
              </div>
            </div>
          `:'<div style="font-size:0.77rem;color:var(--text-secondary);">Se creará en COP$0 para vincularlo a tu Meta Negocio. Cada aporte mensual se registra como transferencia.</div>'}
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <div>
              <div style="font-weight:800;font-size:0.95rem;">CDT Estudio (30 días)</div>
              <div style="font-size:0.74rem;color:var(--text-muted);">Inversión Virtual · Desde COP$500.000</div>
            </div>
            <button type="button" class="btn btn--soft btn--sm" data-toggle-cdt="est">
              ${t.cdtEstOpened?"Ya lo tengo":"Aún no lo abro"}
            </button>
          </div>
          ${t.cdtEstOpened?`
            <div class="field">
              <label>Monto actual CDT Estudio (COP$)</label>
              <input class="input" type="text" inputmode="numeric" data-bal="cdtEstAmount" placeholder="0" value="${t.cdtEstAmount?H(t.cdtEstAmount):""}" />
            </div>
            <div class="field-grid">
              <div class="field" style="margin-bottom:0;">
                <label>Tasa % E.A. (opcional)</label>
                <input class="input" type="number" inputmode="decimal" step="0.01" data-text="cdtEstRate" placeholder="Ver en app" value="${t.cdtEstRate}" />
              </div>
              <div class="field" style="margin-bottom:0;">
                <label>Vencimiento real</label>
                <input class="input" type="date" data-text="cdtEstMaturityDate" value="${t.cdtEstMaturityDate||ae(W(),30)}" />
              </div>
            </div>
          `:'<div style="font-size:0.77rem;color:var(--text-secondary);">Se creará en COP$0 para vincularlo a tu Meta Estudio (ciclo cada 6 meses).</div>'}
        </div>

        <div class="card">
          <div style="font-weight:800;font-size:0.95rem;margin-bottom:8px;">Tarjeta de crédito Banco de Bogotá</div>
          <div class="field-grid">
            <div class="field">
              <label>Cupo total (COP$)</label>
              <input class="input" type="text" inputmode="numeric" data-bal="tcLimit" placeholder="0" value="${t.tcLimit?H(t.tcLimit):""}" />
            </div>
            <div class="field">
              <label>Cupo disponible (COP$)</label>
              <input class="input" type="text" inputmode="numeric" data-bal="tcAvailable" placeholder="0" value="${t.tcAvailable?H(t.tcAvailable):""}" />
            </div>
          </div>

          <div class="kpi-box" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;">
            <span class="kpi-box__label">Deuda calculada (total − disponible)</span>
            <strong id="ob-tc-debt-live" style="font-size:1rem;color:${g>0?"var(--danger)":"var(--cat-income)"};font-variant-numeric:tabular-nums;">
              ${C(g)}
            </strong>
          </div>

          <div id="ob-tc-error" class="ob-error-box" style="display:${A?"block":"none"};margin-bottom:10px;">
            El cupo disponible no puede ser mayor que el cupo total.
          </div>

          <div class="field-grid">
            <div class="field" style="margin-bottom:0;">
              <label>Día de corte (1-31)</label>
              <input class="input" type="number" inputmode="numeric" min="1" max="31" data-day-num="tcCutDay" value="${t.tcCutDay}" />
            </div>
            <div class="field" style="margin-bottom:0;">
              <label>Día de pago (1-31)</label>
              <input class="input" type="number" inputmode="numeric" min="1" max="31" data-day-num="tcPayDay" value="${t.tcPayDay}" />
            </div>
          </div>
        </div>
      </div>
    `},p=()=>{const g=ke(t),A=Math.max(1,t.salary||g.totalExpenses||1),k=t.salary>0?Math.round(g.totalExpenses/t.salary*100):0,r=t.salary>0?Math.max(0,Math.round(g.available/t.salary*100)):0,N=[{name:"Alquiler",val:g.rent,color:"#9B6B1E",icon:"home"},{name:"Suscripciones",val:g.subs,color:"#7B4FD4",icon:"tv"},{name:"Transporte (moto)",val:g.transport,color:"#2B60C9",icon:"bike"},{name:"Alimentación",val:g.food,color:"#DC6A26",icon:"utensils"},{name:"Servicios",val:g.services,color:"#12919B",icon:"zap"}],T=[...N.filter(L=>L.val>0).map(L=>({pct:L.val/A*100,color:L.color})),...g.available>0?[{pct:g.available/A*100,color:"#2E8B57"}]:[]].map(L=>`<div class="stacked-bar__seg" style="width:${L.pct.toFixed(2)}%;background:${L.color};"></div>`).join(""),P=N.map(L=>{const E=t.salary>0?Math.round(L.val/t.salary*100):0;return`
          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name">
                <span class="cat-chip" style="background:${L.color};">${x(L.icon,{size:14})}</span>
                ${L.name}
              </span>
              <span style="font-variant-numeric:tabular-nums;font-size:0.84rem;">
                <strong>${C(L.val)}</strong> <span style="color:var(--text-muted);">(${E}%)</span>
              </span>
            </div>
            <div class="progress-bar">
              <div class="progress-bar__fill" style="width:${Math.min(100,E)}%;background:${L.color};"></div>
            </div>
          </div>
        `}).join("");return`
      <div class="ob-step-anim">
        <h1 class="ob-title">Análisis de tu presupuesto</h1>
        <p class="ob-subtitle">Basado en tu salario planeado de ${C(t.salary)}</p>

        ${g.remaining<0?`<div class="ob-warning-box"><strong>Atención:</strong> Tus gastos planeados superan tu salario por <strong>${C(Math.abs(g.remaining))}</strong> al mes. Puedes volver y ajustar cualquier monto.</div>`:""}

        <div class="card">
          <div class="stacked-bar">${T}</div>
          <div class="kpi-pair" style="margin-bottom:0;">
            <div class="kpi-box">
              <div class="kpi-box__label">Gastos planeados (${k}%)</div>
              <div class="kpi-box__value" style="color:var(--danger);">${C(g.totalExpenses)}</div>
            </div>
            <div class="kpi-box">
              <div class="kpi-box__label">Disponible ahorro (${r}%)</div>
              <div class="kpi-box__value" style="color:var(--cat-income);">${C(g.available)}</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="section-header" style="margin-top:0;">
            <h2 class="section-title">Desglose mensual</h2>
            <span class="section-meta">% del salario</span>
          </div>
          ${P}
        </div>
      </div>
    `},b=()=>{const A=Math.min(3e7,t.goalAmount),k=Math.round(A/3e7*100),r=Wt(t.goalAmount),N=we(t.goalMonths),{available:T}=ke(t),P=t.cdtNegOpened&&Number(t.cdtNegAmount)||0,L=t.goalAmount>0?Math.ceil(Math.max(0,t.goalAmount-P)/Math.max(1,t.goalMonths)):0,E=t.studyAmount>0?Math.ceil(t.studyAmount/6):0,M=L+E,o=M>0&&M>T,c=ps.map(f=>`
      <button type="button" class="goal-img-opt ${t.goalImage===f.key?"is-selected":""}" data-goal-img="${f.key}">
        <img src="${f.src}" alt="${f.label}" />
        <span>${f.label}</span>
      </button>
    `).join("");return`
      <div class="ob-step-anim">
        <h1 class="ob-title">¿Cuánto quieres lograr ahorrar?</h1>
        <p class="ob-subtitle">Define tu meta principal de ahorro y opcionalmente tu meta de estudio.</p>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:0.95rem;">1. Meta de ahorro</strong>
            <span class="day-group__badge day-group__badge--accent">Ahorro</span>
          </div>

          <div style="text-align:center;">
            <div id="ob-goal-display" style="font-size:1.7rem;font-weight:900;font-variant-numeric:tabular-nums;color:${r};transition:color 180ms;">
              ${C(t.goalAmount)}
            </div>
            <div style="font-size:0.76rem;color:var(--text-muted);" id="ob-goal-eta-hint">
              Plazo: ${t.goalMonths} meses (${N.label}) · Aporte sugerido: ${C(L)}/mes
            </div>
          </div>

          <input
            id="ob-goal-slider"
            class="goal-slider"
            type="range"
            min="0"
            max="30000000"
            step="100000"
            value="${A}"
            style="--slider-color:${r};background:linear-gradient(90deg, ${r} ${k}%, var(--ring-track) ${k}%);"
          />

          <div class="ob-money-input-wrap" style="--active-cat-color:${r};">
            <span id="ob-goal-prefix" class="ob-money-prefix ${t.goalAmount>0?"":"ob-money-prefix--pale"}" style="color:${t.goalAmount>0?r:""};">COP$</span>
            <input
              id="ob-goal-amount-input"
              class="ob-money-input ${t.goalAmount>0?"":"ob-money-input--pale"}"
              style="color:${t.goalAmount>0?r:""};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${t.goalAmount>0?H(t.goalAmount):""}"
            />
          </div>

          <div class="field-grid">
            <div class="field">
              <label>Nombre</label>
              <input id="ob-goal-name" class="input" type="text" placeholder="Meta Negocio" value="${t.goalName}" />
            </div>
            <div class="field">
              <label>Plazo (meses)</label>
              <input id="ob-goal-months" class="input" type="number" inputmode="numeric" min="1" max="120" value="${t.goalMonths}" />
            </div>
          </div>

          <div style="font-size:0.74rem;font-weight:700;color:var(--text-secondary);">Imagen de la meta</div>
          <div class="goal-img-grid">${c}</div>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:0.95rem;">2. Meta Estudio (cada 6 meses)</strong>
            <span class="day-group__badge">CDT Estudio</span>
          </div>
          <div class="field">
            <label>Valor del semestre (estimado editable después)</label>
            <input id="ob-study-amount" class="input" type="text" inputmode="numeric" placeholder="Ej: 2.400.000 (opcional)" value="${t.studyAmount>0?H(t.studyAmount):""}" />
          </div>
          <div style="font-size:0.78rem;color:var(--text-secondary);" id="ob-study-monthly-hint">
            Aporte mensual sugerido (valor ÷ 6): <strong>${C(E)}/mes</strong>
          </div>
        </div>

        <div class="kpi-box" style="margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:4px;">
            <span>Ahorro planeado metas (no gasto)</span>
            <strong id="ob-goals-sum-live">${C(M)}/mes</strong>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);">
            <span>Disponible para ahorrar (Paso 8)</span>
            <strong>${C(T)}/mes</strong>
          </div>
        </div>

        <div id="ob-goals-warn" class="ob-warning-box" style="display:${o?"block":"none"};">
          <strong>Atención:</strong> La suma de aportes (${C(M)}/mes) supera tu disponible para ahorrar (${C(T)}/mes). Puedes ajustar plazos o valores.
        </div>
      </div>
    `},$=()=>{const{available:g,plans:A}=pt(t),k=Number(t.goalAmount)||0,r=k>0?Math.ceil(k/Math.max(1,t.goalMonths)):0,N=k>0&&(g<=0||Math.round(g*.95)<r),T=A.map(P=>{const L=t.selectedPlan===P.id&&!P.emptyEstimate;let E="";return P.emptyEstimate?E=`
            <div class="plan-card__meta" style="margin-bottom:8px;">
              Campo opcional: escribe abajo tu ganancia mensual estimada de Julifor3D para calcular este plan. Si lo dejas vacío no se inventará ningún valor.
            </div>
          `:k<=0?E=`<div class="plan-card__meta">Ahorro sugerido: <strong>${C(P.monthly)}/mes</strong> (sin meta definida).</div>`:P.monthly<=0?E='<div class="plan-card__meta" style="color:var(--danger);">Sin disponible mensual suficiente para calcular fecha.</div>':E=`
            <div class="plan-card__meta">
              Ahorro mensual: <strong>${C(P.monthly)}</strong><br />
              Fecha estimada: <strong>${P.etaLabel}</strong> (${P.monthsNeeded} ${P.monthsNeeded===1?"mes":"meses"})
              ${P.meetsDeadline?' · <span style="color:var(--cat-income);font-weight:800;">Cumple tu plazo</span>':` · <span style="color:var(--warning);font-weight:800;">Supera tu plazo de ${t.goalMonths} m</span>`}
            </div>
          `,`
          <div class="plan-card ${L?"is-selected":""}" data-plan-pick="${P.id}" role="button" tabindex="0">
            <div class="plan-card__head">
              <span class="plan-card__name">${P.name}</span>
              <span class="plan-card__tag">${P.tag}</span>
            </div>
            ${E}
            ${P.id==="julifor3d"?`
              <div class="field" style="margin-top:10px;margin-bottom:0;" data-stop-plan-click>
                <label>Ganancia mensual estimada Julifor3D (opcional)</label>
                <input
                  id="ob-j3d-estimate"
                  class="input"
                  type="text"
                  inputmode="numeric"
                  placeholder="Déjalo vacío si prefieres no estimar"
                  value="${t.julifor3dEstimate?H(G(t.julifor3dEstimate)):""}"
                />
              </div>
            `:""}
          </div>
        `}).join("");return`
      <div class="ob-step-anim">
        <h1 class="ob-title">Propuestas para tu meta</h1>
        <p class="ob-subtitle">
          ${k>0?`Meta: ${C(k)} en ${t.goalMonths} meses · Disponible: ${C(g)}/mes`:`Disponible mensual: ${C(g)}`}
        </p>

        ${N?`
          <div class="ob-warning-box">
            <strong>Aviso:</strong> Para lograr <strong>${C(k)}</strong> en ${t.goalMonths} meses necesitas <strong>${C(r)}/mes</strong>, pero tu disponible actual es <strong>${C(g)}/mes</strong> (te faltan <strong>${C(Math.max(0,r-g))}/mes</strong>). Puedes elegir un plazo más realista o sumar un estimado de Julifor3D.
          </div>
        `:""}

        ${T}
      </div>
    `},y=()=>{const{plans:g}=pt(t),A=g.find(I=>I.id===t.selectedPlan&&!I.emptyEstimate)||g.find(I=>I.id==="balanced")||g[0],k=(Number(t.nequiBalance)||0)+(Number(t.bancolombiaBalance)||0)+(Number(t.efectivoBalance)||0),r=(t.cdtNegOpened&&Number(t.cdtNegAmount)||0)+(t.cdtEstOpened&&Number(t.cdtEstAmount)||0),N=He(t),T=k+r-N,P=t.goalAmount>0&&(A!=null&&A.monthsNeeded)?Math.min(60,A.monthsNeeded):12,E=((A==null?void 0:A.monthly)||0)*P,M=T+E,o=Math.max(1,k+r+E),c=Math.round(k/o*100),f=Math.round(r/o*100),S=Math.round(E/o*100),F=T>0?Math.round(E/T*100):E>0?100:0;return`
      <div class="ob-step-anim">
        <div style="text-align:center;margin-bottom:6px;">
          <img src="./assets/wolf-avatar.png" alt="JFinanzas" style="width:62px;height:62px;border-radius:50%;object-fit:cover;box-shadow:var(--shadow-md);" />
        </div>
        <h1 class="ob-title">Así podría ser tu patrimonio</h1>
        <p class="ob-subtitle">Proyección a ${P} meses con el plan <strong>${(A==null?void 0:A.name)||"Equilibrado"}</strong></p>

        <div class="card" style="text-align:center;">
          <div style="font-size:0.78rem;font-weight:700;color:var(--text-muted);">Patrimonio proyectado</div>
          <div style="font-size:2rem;font-weight:900;color:var(--cat-income);margin:4px 0;font-variant-numeric:tabular-nums;">
            ${C(M)}
          </div>
          <div style="font-size:0.82rem;color:var(--text-secondary);">
            Hoy: <strong>${C(T)}</strong> · Crecimiento estimado: <strong style="color:var(--cat-income);">+${F}%</strong>
          </div>

          <div class="stacked-bar" style="margin-top:14px;">
            ${c>0?`<div class="stacked-bar__seg" style="width:${c}%;background:#1864EB;"></div>`:""}
            ${f>0?`<div class="stacked-bar__seg" style="width:${f}%;background:#12919B;"></div>`:""}
            ${S>0?`<div class="stacked-bar__seg" style="width:${S}%;background:#2E8B57;"></div>`:""}
          </div>
        </div>

        <div class="card">
          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name"><span class="cat-chip" style="background:#1864EB;">${x("wallet",{size:14})}</span>Cuentas actuales</span>
              <span><strong>${C(k)}</strong> (${c}%)</span>
            </div>
            <div class="progress-bar"><div class="progress-bar__fill" style="width:${c}%;background:#1864EB;"></div></div>
          </div>

          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name"><span class="cat-chip" style="background:#12919B;">${x("landmark",{size:14})}</span>CDT Bancolombia</span>
              <span><strong>${C(r)}</strong> (${f}%)</span>
            </div>
            <div class="progress-bar"><div class="progress-bar__fill" style="width:${f}%;background:#12919B;"></div></div>
          </div>

          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name"><span class="cat-chip" style="background:#2E8B57;">${x("trending",{size:14})}</span>Ahorro acumulado (${P}m)</span>
              <span><strong>${C(E)}</strong> (${S}%)</span>
            </div>
            <div class="progress-bar"><div class="progress-bar__fill" style="width:${S}%;background:#2E8B57;"></div></div>
          </div>

          ${N>0?`<div style="font-size:0.78rem;color:var(--danger);font-weight:700;margin-top:10px;">Deuda actual tarjeta Banco de Bogotá descontada: ${C(-N)}</div>`:""}
        </div>
      </div>
    `},l=()=>{const g=t.modal;if(!g)return"";if(g.type==="salary-day"||g.type==="rent-day"||g.type==="food-day"){const A=g.type==="salary-day"?{title:"¿Qué día del mes te pagan?",color:"#2E8B57",selected:t.salaryDay,optional:!1,amount:t.salary,label:"Salario mensual"}:g.type==="rent-day"?{title:"¿Qué día del mes pagas el alquiler?",color:"#9B6B1E",selected:t.rentDay,optional:!1,amount:t.rentAmount,label:"Alquiler"}:{title:"¿Qué día del mes? (opcional)",color:"#DC6A26",selected:t.foodDay,optional:!0,amount:t.foodAmount,label:"Alimentación"};return`
        <div class="ob-modal-backdrop" data-modal-close style="--active-cat-color:${A.color};">
          <div class="ob-modal-card" data-modal-stop>
            <div class="ob-modal-handle"></div>
            <div class="ob-modal-head">
              <div>
                <div style="font-size:0.76rem;font-weight:700;color:var(--text-muted);">${A.label} · ${C(A.amount)}</div>
                <div style="font-size:1.05rem;font-weight:900;">${A.title}</div>
              </div>
              <button type="button" class="icon-btn" data-modal-close aria-label="Cerrar">${x("x",{size:18})}</button>
            </div>
            ${ut(A.selected,{optional:A.optional,dataAttr:"data-modal-day"})}
            <button type="button" class="btn btn--primary btn--block" style="background:${A.color};margin-top:16px;" data-modal-confirm-day>
              ${x("check",{size:18})} ¡Listo!
            </button>
          </div>
        </div>
      `}if(g.type==="moto-freq"){const A=t.motoFrequency==="weekly",k=Me(t),r=ga.map(N=>`
        <button type="button" class="weekday-pill ${t.motoWeekday===N.id?"is-selected":""}" data-modal-weekday="${N.id}">
          ${N.short}
        </button>
      `).join("");return`
        <div class="ob-modal-backdrop" data-modal-close style="--active-cat-color:#2B60C9;">
          <div class="ob-modal-card" data-modal-stop>
            <div class="ob-modal-handle"></div>
            <div class="ob-modal-head">
              <div>
                <div style="font-size:0.76rem;font-weight:700;color:var(--text-muted);">Transporte (moto) · ${C(t.motoAmount)}</div>
                <div style="font-size:1.05rem;font-weight:900;">¿Con qué frecuencia pagas?</div>
              </div>
              <button type="button" class="icon-btn" data-modal-close aria-label="Cerrar">${x("x",{size:18})}</button>
            </div>

            <div class="segmented segmented--two" style="margin-bottom:12px;">
              <button type="button" class="segmented__btn ${A?"is-active":""}" data-modal-freq="weekly">Semanal</button>
              <button type="button" class="segmented__btn ${A?"":"is-active"}" data-modal-freq="monthly">Mensual</button>
            </div>

            <div class="kpi-box" style="text-align:center;margin-bottom:12px;">
              <div class="kpi-box__label">${A?"Total mensual (valor × 4,33)":"Total mensual (sin multiplicar)"}</div>
              <div class="kpi-box__value" style="color:#2B60C9;">${C(k)}</div>
            </div>

            ${A?`
              <div class="day-picker-title">¿Qué día de la semana suele ser?</div>
              <div class="weekday-grid">${r}</div>
            `:`
              <div class="day-picker-title">¿Qué día del mes? (opcional)</div>
              ${ut(t.motoDay,{optional:!0,dataAttr:"data-modal-moto-day"})}
            `}

            <button type="button" class="btn btn--primary btn--block" style="background:#2B60C9;margin-top:16px;" data-modal-confirm-moto>
              ${x("check",{size:18})} Confirmar transporte
            </button>
          </div>
        </div>
      `}if(g.type==="catalog-item"){const A=g.kind==="sub",k=A?"#7B4FD4":"#12919B",r=(g.draftAmount||0)>0,N=g.isCustom?`<span class="brand-badge" style="width:38px;height:38px;background:${k};color:#fff;">+</span>`:ct(g.draftName,{bg:g.bg||k,fg:g.fg||"#FFFFFF",shortLabel:g.short||"",size:38});return`
        <div class="ob-modal-backdrop" data-modal-close style="--active-cat-color:${k};">
          <div class="ob-modal-card" data-modal-stop>
            <div class="ob-modal-handle"></div>
            <div class="ob-modal-head">
              <div style="display:flex;align-items:center;gap:10px;">
                ${N}
                <div>
                  <div style="font-size:1.05rem;font-weight:900;">${g.isCustom?A?"Nueva suscripción":"Nuevo servicio":g.draftName}</div>
                  <div style="font-size:0.76rem;color:var(--text-muted);">Valor mensual y día de pago</div>
                </div>
              </div>
              <button type="button" class="icon-btn" data-modal-close aria-label="Cerrar">${x("x",{size:18})}</button>
            </div>

            ${g.isCustom?`<div class="field"><label>Nombre</label><input id="ob-modal-item-name" class="input" type="text" placeholder="${A?"Ej: HBO Max, Crunchyroll...":"Ej: Parabólica, Seguro..."}" value="${g.draftName||""}" /></div>`:""}

            <div style="font-size:0.78rem;font-weight:700;color:var(--text-secondary);text-align:center;">Monto mensual</div>
            <div class="ob-money-input-wrap">
              <span id="ob-modal-amt-prefix" class="ob-money-prefix ${r?"":"ob-money-prefix--pale"}" style="color:${r?k:""};">COP$</span>
              <input
                id="ob-modal-item-amt"
                class="ob-money-input ${r?"":"ob-money-input--pale"}"
                style="color:${r?k:""};"
                type="text"
                inputmode="numeric"
                placeholder="0"
                value="${r?H(g.draftAmount):""}"
              />
            </div>

            <div class="day-picker-title">¿Qué día del mes se cobra? (Día ${g.draftDay})</div>
            ${ut(g.draftDay,{optional:!1,dataAttr:"data-modal-item-day"})}

            <div class="quick-actions" style="margin-top:16px;margin-bottom:0;">
              ${g.existingId?'<button type="button" class="btn btn--danger-outline" data-modal-item-remove>Quitar</button>':'<button type="button" class="btn btn--soft" data-modal-close>Cancelar</button>'}
              <button type="button" class="btn btn--primary" style="background:${k};" data-modal-item-save>
                ${x("check",{size:17})} Guardar
              </button>
            </div>
          </div>
        </div>
      `}return""},h=async()=>{const g=He(t),A=[{id:"acc_nequi",name:"Nequi",type:"wallet",balance:Math.round(t.nequiBalance||0),tag:"Billetera",color:"#DA0081",gradient:"linear-gradient(135deg, #210049 0%, #DA0081 100%)"},{id:"acc_bancolombia",name:"Bancolombia",type:"bank",balance:Math.round(t.bancolombiaBalance||0),tag:"Ahorros",color:"#2C3540",gradient:"linear-gradient(135deg, #1E242B 0%, #3E4A59 55%, #FDDA24 160%)"},{id:"acc_efectivo",name:"Efectivo",type:"cash",balance:Math.round(t.efectivoBalance||0),tag:"Bolsillo",color:"#2E8B57",gradient:"linear-gradient(135deg, #1D5E3A 0%, #34A064 100%)"},...t.cdtNegOpened?[{id:"acc_cdt_negocio",name:"CDT Negocio",type:"cdt",balance:Math.round(t.cdtNegAmount||0),tag:"CDT 30d",color:"#0D8088",gradient:"linear-gradient(135deg, #094D5C 0%, #1496A6 100%)",cdt_opened:1,cdt_term_months:1,cdt_rate:t.cdtNegRate?Number(t.cdtNegRate):null,cdt_maturity_date:t.cdtNegMaturityDate||ae(W(),30)}]:[],...t.cdtEstOpened?[{id:"acc_cdt_estudio",name:"CDT Estudio",type:"cdt",balance:Math.round(t.cdtEstAmount||0),tag:"CDT 30d",color:"#1E60A8",gradient:"linear-gradient(135deg, #0D3B66 0%, #2563EB 100%)",cdt_opened:1,cdt_term_months:1,cdt_rate:t.cdtEstRate?Number(t.cdtEstRate):null,cdt_maturity_date:t.cdtEstMaturityDate||ae(W(),30)}]:[],{id:"acc_tc_bogota",name:"Banco de Bogotá",type:"credit_card",balance:-Math.abs(Math.round(g)),credit_limit:Math.round(t.tcLimit||0),tag:"T. Crédito",color:"#1B4FD8",gradient:"linear-gradient(135deg, #0A2563 0%, #1B4FD8 75%, #E11D48 150%)",cut_day:Math.min(31,Math.max(1,Number(t.tcCutDay)||15)),pay_day:Math.min(31,Math.max(1,Number(t.tcPayDay)||30))}],k=[];t.salary>0&&k.push({id:"plan_salary",name:"Salario mensual",category_id:"salary",type:"income",amount:t.salary,frequency:"monthly",pay_day:t.salaryDay,account_id:"acc_bancolombia"}),t.rentAmount>0&&k.push({id:"plan_rent",name:"Alquiler",category_id:"rent",type:"expense",amount:t.rentAmount,frequency:"monthly",pay_day:t.rentDay});for(const L of t.subscriptions)L.amount>0&&k.push({id:`plan_sub_${L.id}`,name:L.name,category_id:"subs",type:"expense",amount:L.amount,frequency:"monthly",pay_day:L.day,subscription_brand:L.name});if(t.motoAmount>0){const L=t.motoFrequency==="weekly";k.push({id:"plan_transport_moto",name:"Transporte (moto)",category_id:"transport",type:"expense",amount:Me(t),frequency:L?"weekly":"monthly",weekly_base:L?t.motoAmount:null,pay_day:L?null:t.motoDay,weekday:L?t.motoWeekday:null})}t.foodAmount>0&&k.push({id:"plan_food",name:"Alimentación",category_id:"food",type:"expense",amount:t.foodAmount,frequency:"monthly",pay_day:t.foodDay});for(const L of t.services)L.amount>0&&k.push({id:`plan_srv_${L.id}`,name:L.name,category_id:"services",type:"expense",amount:L.amount,frequency:"monthly",pay_day:L.day});const{plans:r,j3dExtra:N}=pt(t),T=r.find(L=>L.id===t.selectedPlan&&!L.emptyEstimate)||r.find(L=>L.id==="balanced")||r[0],P=[];if(t.goalAmount>0){const L=t.cdtNegOpened?Math.round(t.cdtNegAmount||0):0,E=Math.ceil(Math.max(0,t.goalAmount-L)/Math.max(1,t.goalMonths));P.push({id:"goal_ahorro",name:(t.goalName||"Meta de ahorro").trim(),target_amount:t.goalAmount,saved_amount:L,target_date:we(t.goalMonths).iso,image_key:t.goalImage||"ahorro",plan_type:(T==null?void 0:T.id)||"balanced",monthly_contribution:E,account_id:t.cdtNegOpened?"acc_cdt_negocio":null,goal_type:"general",recurring_months:0,cycle_number:1})}if(t.studyAmount>0){const L=t.cdtEstOpened?Math.round(t.cdtEstAmount||0):0;P.push({id:"goal_estudio",name:(t.studyName||"Semestre Estudio").trim(),target_amount:t.studyAmount,saved_amount:L,target_date:we(6).iso,image_key:t.studyImage||"estudio",plan_type:(T==null?void 0:T.id)||"balanced",monthly_contribution:Math.ceil(t.studyAmount/6),account_id:t.cdtEstOpened?"acc_cdt_estudio":null,goal_type:"estudio",recurring_months:6,cycle_number:1})}await Za({accounts:A,plannedItems:k,goals:P,julifor3dEstimate:N,selectedPlan:(T==null?void 0:T.id)||"balanced"}),U("¡Configuración guardada en SQLite!"),a()},w=()=>{let g="";switch(t.step){case 1:g=i();break;case 2:g=d();break;case 3:g=m({color:"#7B4FD4",iconName:"tv",title:"Suscripciones",subtitle:"Toca cada suscripción para ingresar valor y día",catalog:Vt,items:t.subscriptions,addBtnLabel:"Otra",kind:"sub"});break;case 4:g=u();break;case 5:g=v();break;case 6:g=m({color:"#12919B",iconName:"zap",title:"Servicios",subtitle:"Gas, plan móvil y otros servicios con día de pago",catalog:Xt,items:t.services,addBtnLabel:"Otro",kind:"srv"});break;case 7:g=_();break;case 8:g=p();break;case 9:g=b();break;case 10:g=$();break;case 11:default:g=y();break}const A=t.step>1,k=t.step>=2&&t.step<=10,r=t.step===1?"#2E8B57":t.step===2?"#9B6B1E":t.step===3?"#7B4FD4":t.step===4?"#2B60C9":t.step===5?"#DC6A26":t.step===6?"#12919B":"var(--accent)";e.innerHTML=`
      <div class="ob-shell">
        <div class="ob-topbar">
          <button type="button" class="ob-back-btn ${A?"":"ob-back-btn--hidden"}" data-ob-back aria-label="Regresar">
            ${x("chevron-left",{size:22})}
          </button>
          <span class="ob-step-indicator">Paso ${t.step} de 11</span>
          <button type="button" class="ob-skip-btn ${k?"":"ob-skip-btn--hidden"}" data-ob-skip>Omitir</button>
        </div>

        <div class="ob-scroll" id="ob-scroll">${g}</div>

        <div class="ob-footer">
          <button type="button" class="btn btn--primary btn--block" id="ob-continue-btn" style="background:${r};">
            ${t.step===11?"Continuar a Movimientos":"Continuar"}
          </button>
        </div>
        ${l()}
      </div>
    `,q()},q=()=>{var g,A,k,r,N,T,P,L,E,M;if((g=e.querySelector("[data-ob-back]"))==null||g.addEventListener("click",()=>{if(!(n||t.step<=1)){if(t.modal){t.modal=null,w();return}t.step-=1,w()}}),(A=e.querySelector("[data-ob-skip]"))==null||A.addEventListener("click",()=>{t.step===2&&(t.rentAmount=0),t.step===3&&(t.subscriptions=[]),t.step===4&&(t.motoAmount=0),t.step===5&&(t.foodAmount=0),t.step===6&&(t.services=[]),t.step===9&&(t.goalAmount=0),t.modal=null,t.step=Math.min(11,t.step+1),w()}),e.querySelectorAll("[data-open-modal]").forEach(o=>{o.addEventListener("click",()=>{t.modal={type:o.dataset.openModal,advanceOnConfirm:!1},w()})}),(k=e.querySelector("#ob-continue-btn"))==null||k.addEventListener("click",async()=>{var o;if(!n){if(t.step===1){if(t.salary<=0){U("Ingresa tu salario mensual para comenzar"),(o=e.querySelector("#ob-salary-input"))==null||o.focus();return}t.modal={type:"salary-day",advanceOnConfirm:!0},w();return}if(t.step===2&&t.rentAmount>0){t.modal={type:"rent-day",advanceOnConfirm:!0},w();return}if(t.step===4&&t.motoAmount>0){t.modal={type:"moto-freq",advanceOnConfirm:!0},w();return}if(t.step===5&&t.foodAmount>0){t.modal={type:"food-day",advanceOnConfirm:!0},w();return}if(t.step===7&&lt(t)){U("El cupo disponible no puede ser mayor que el cupo total");return}if(t.step===11){await h();return}t.modal=null,t.step+=1,w()}}),t.modal&&(e.querySelectorAll("[data-modal-close]").forEach(o=>{o.addEventListener("click",()=>{t.modal=null,w()})}),(r=e.querySelector("[data-modal-stop]"))==null||r.addEventListener("click",o=>o.stopPropagation()),e.querySelectorAll("[data-modal-day]").forEach(o=>{o.addEventListener("click",()=>{const c=o.dataset.modalDay==="none"?null:Number(o.dataset.modalDay);t.modal.type==="salary-day"&&(t.salaryDay=c||30),t.modal.type==="rent-day"&&(t.rentDay=c||5),t.modal.type==="food-day"&&(t.foodDay=c),w()})}),(N=e.querySelector("[data-modal-confirm-day]"))==null||N.addEventListener("click",()=>{const{type:o,advanceOnConfirm:c}=t.modal;if(t.modal=null,o==="salary-day"&&c){w(),requestAnimationFrame(()=>s());return}c&&(t.step+=1),w()}),e.querySelectorAll("[data-modal-freq]").forEach(o=>{o.addEventListener("click",()=>{t.motoFrequency=o.dataset.modalFreq,w()})}),e.querySelectorAll("[data-modal-weekday]").forEach(o=>{o.addEventListener("click",()=>{t.motoWeekday=Number(o.dataset.modalWeekday),w()})}),e.querySelectorAll("[data-modal-moto-day]").forEach(o=>{o.addEventListener("click",()=>{t.motoDay=o.dataset.modalMotoDay==="none"?null:Number(o.dataset.modalMotoDay),w()})}),(T=e.querySelector("[data-modal-confirm-moto]"))==null||T.addEventListener("click",()=>{var c;const o=(c=t.modal)==null?void 0:c.advanceOnConfirm;t.modal=null,o&&(t.step=5),w()}),t.modal.type==="catalog-item")){const o=t.modal.kind==="sub",c=o?"#7B4FD4":"#12919B",f=o?t.subscriptions:t.services,S=e.querySelector("#ob-modal-item-name");S==null||S.addEventListener("input",()=>{t.modal.draftName=S.value});const F=e.querySelector("#ob-modal-item-amt"),I=e.querySelector("#ob-modal-amt-prefix");F==null||F.addEventListener("input",()=>{const B=G(F.value);t.modal.draftAmount=B,F.value=B>0?H(B):"";const V=B>0;F.classList.toggle("ob-money-input--pale",!V),I==null||I.classList.toggle("ob-money-prefix--pale",!V),F.style.color=V?c:"",I&&(I.style.color=V?c:"")}),e.querySelectorAll("[data-modal-item-day]").forEach(B=>{B.addEventListener("click",()=>{t.modal.draftDay=Number(B.dataset.modalItemDay),w()})}),(P=e.querySelector("[data-modal-item-remove]"))==null||P.addEventListener("click",()=>{const B=f.findIndex(V=>V.id===t.modal.existingId);B>=0&&f.splice(B,1),t.modal=null,w()}),(L=e.querySelector("[data-modal-item-save]"))==null||L.addEventListener("click",()=>{const B=Number(t.modal.draftAmount)||0,V=(t.modal.draftName||"").trim();if(!V){U("Escribe un nombre para guardarlo");return}if(B<=0){U("Ingresa un monto mayor a COP$0");return}if(t.modal.existingId){const K=f.find(Y=>Y.id===t.modal.existingId);K&&(K.name=V,K.amount=B,K.day=t.modal.draftDay)}else f.push({id:t.modal.catalogId||`custom_${Date.now()}`,name:V,amount:B,day:t.modal.draftDay,bg:t.modal.bg||c,fg:t.modal.fg||"#FFFFFF",short:t.modal.short||V.slice(0,2).toUpperCase()});t.modal=null,w()})}if(t.step===1){const o=e.querySelector("#ob-salary-input"),c=e.querySelector("#ob-salary-prefix"),f=e.querySelector("#ob-salary-ring-text");o==null||o.addEventListener("input",()=>{t.salary=G(o.value),o.value=t.salary>0?H(t.salary):"";const S=t.salary>0;o.classList.toggle("ob-money-input--pale",!S),c==null||c.classList.toggle("ob-money-prefix--pale",!S),o.style.color=S?"#2E8B57":"",c&&(c.style.color=S?"#2E8B57":""),f&&(f.textContent=C(t.salary),f.className=`ob-money-display ${S?"ob-money-display--green":"ob-money-display--pale"}`)})}if(t.step===2){const o=e.querySelector("#ob-rent-input"),c=e.querySelector("#ob-cat-prefix");o==null||o.addEventListener("input",()=>{t.rentAmount=G(o.value),o.value=t.rentAmount>0?H(t.rentAmount):"";const f=t.rentAmount>0;o.classList.toggle("ob-money-input--pale",!f),c==null||c.classList.toggle("ob-money-prefix--pale",!f),o.style.color=f?"#9B6B1E":"",c&&(c.style.color=f?"#9B6B1E":""),mt(e,t)})}if(t.step===3||t.step===6){const o=t.step===3,c=o?t.subscriptions:t.services,f=o?Vt:Xt;e.querySelectorAll("[data-cat-pick]").forEach(S=>{S.addEventListener("click",()=>{const F=S.dataset.catPick,I=c.find(V=>V.id===F),B=f.find(V=>V.id===F);t.modal={type:"catalog-item",kind:o?"sub":"srv",isCustom:!B,catalogId:(B==null?void 0:B.id)||null,existingId:(I==null?void 0:I.id)||null,draftName:(I==null?void 0:I.name)||(B==null?void 0:B.name)||"",draftAmount:(I==null?void 0:I.amount)||0,draftDay:(I==null?void 0:I.day)||15,bg:(B==null?void 0:B.bg)||(I==null?void 0:I.bg),fg:(B==null?void 0:B.fg)||(I==null?void 0:I.fg),short:(B==null?void 0:B.short)||(I==null?void 0:I.short)},w(),setTimeout(()=>{var V;return(V=e.querySelector("#ob-modal-item-amt"))==null?void 0:V.focus()},80)})}),(E=e.querySelector("[data-cat-add-custom]"))==null||E.addEventListener("click",()=>{t.modal={type:"catalog-item",kind:o?"sub":"srv",isCustom:!0,catalogId:null,existingId:null,draftName:"",draftAmount:0,draftDay:15},w(),setTimeout(()=>{var S;return(S=e.querySelector("#ob-modal-item-name"))==null?void 0:S.focus()},80)})}if(t.step===4){const o=e.querySelector("#ob-moto-input"),c=e.querySelector("#ob-moto-prefix"),f=e.querySelector("#ob-moto-monthly");o==null||o.addEventListener("input",()=>{t.motoAmount=G(o.value),o.value=t.motoAmount>0?H(t.motoAmount):"";const S=t.motoAmount>0;o.classList.toggle("ob-money-input--pale",!S),c==null||c.classList.toggle("ob-money-prefix--pale",!S),o.style.color=S?"#2B60C9":"",c&&(c.style.color=S?"#2B60C9":""),f&&(f.textContent=C(Me(t))),mt(e,t)})}if(t.step===5){const o=e.querySelector("#ob-food-input"),c=e.querySelector("#ob-food-prefix");o==null||o.addEventListener("input",()=>{t.foodAmount=G(o.value),o.value=t.foodAmount>0?H(t.foodAmount):"";const f=t.foodAmount>0;o.classList.toggle("ob-money-input--pale",!f),c==null||c.classList.toggle("ob-money-prefix--pale",!f),o.style.color=f?"#DC6A26":"",c&&(c.style.color=f?"#DC6A26":""),mt(e,t)})}if(t.step===7){const o=()=>{const c=He(t),f=lt(t),S=(t.cdtNegOpened&&Number(t.cdtNegAmount)||0)+(t.cdtEstOpened&&Number(t.cdtEstAmount)||0),F=(Number(t.nequiBalance)||0)+(Number(t.bancolombiaBalance)||0)+(Number(t.efectivoBalance)||0)+S-c,I=e.querySelector("#ob-net-worth-live"),B=e.querySelector("#ob-tc-debt-live"),V=e.querySelector("#ob-tc-error"),K=e.querySelector("#ob-continue-btn");I&&(I.textContent=C(F)),B&&(B.textContent=C(c),B.style.color=c>0?"var(--danger)":"var(--cat-income)"),V&&(V.style.display=f?"block":"none"),K&&(K.style.opacity=f?"0.5":"1")};e.querySelectorAll("[data-bal]").forEach(c=>{c.addEventListener("input",()=>{const f=G(c.value);t[c.dataset.bal]=f,c.value=f>0?H(f):"",o()})}),e.querySelectorAll("[data-text]").forEach(c=>{c.addEventListener("input",()=>{t[c.dataset.text]=c.value})}),e.querySelectorAll("[data-day-num]").forEach(c=>{c.addEventListener("input",()=>{const f=Math.min(31,Math.max(1,Number(c.value)||1));t[c.dataset.dayNum]=f})}),e.querySelectorAll("[data-toggle-cdt]").forEach(c=>{c.addEventListener("click",()=>{c.dataset.toggleCdt==="neg"?(t.cdtNegOpened=!t.cdtNegOpened,t.cdtNegOpened?t.cdtNegMaturityDate||(t.cdtNegMaturityDate=ae(W(),30)):t.cdtNegAmount=0):(t.cdtEstOpened=!t.cdtEstOpened,t.cdtEstOpened?t.cdtEstMaturityDate||(t.cdtEstMaturityDate=ae(W(),30)):t.cdtEstAmount=0),w()})})}if(t.step===9){const o=e.querySelector("#ob-goal-slider"),c=e.querySelector("#ob-goal-amount-input"),f=e.querySelector("#ob-goal-prefix"),S=e.querySelector("#ob-goal-display"),F=e.querySelector("#ob-goal-months"),I=e.querySelector("#ob-goal-eta-hint"),B=e.querySelector("#ob-study-amount"),V=e.querySelector("#ob-study-monthly-hint"),K=e.querySelector("#ob-goals-sum-live"),Y=e.querySelector("#ob-goals-warn"),de=3e7,se=()=>{const{available:Q}=ke(t),j=t.cdtNegOpened&&Number(t.cdtNegAmount)||0,Z=t.goalAmount>0?Math.ceil(Math.max(0,t.goalAmount-j)/Math.max(1,t.goalMonths)):0,oe=t.studyAmount>0?Math.ceil(t.studyAmount/6):0,ee=Z+oe;if(I&&(I.textContent=`Plazo: ${t.goalMonths} meses (${we(t.goalMonths).label}) · Aporte sugerido: ${C(Z)}/mes`),V&&(V.innerHTML=`Aporte mensual sugerido (valor ÷ 6): <strong>${C(oe)}/mes</strong>`),K&&(K.textContent=`${C(ee)}/mes`),Y){const be=ee>0&&ee>Q;Y.style.display=be?"block":"none",be&&(Y.innerHTML=`<strong>Atención:</strong> La suma de aportes (${C(ee)}/mes) supera tu disponible para ahorrar (${C(Q)}/mes). Puedes ajustar plazos o valores.`)}},ie=Q=>{const j=Wt(t.goalAmount),Z=Math.min(de,t.goalAmount),oe=Math.round(Z/de*100),ee=t.goalAmount>0;S&&(S.textContent=C(t.goalAmount),S.style.color=j),o&&!Q&&(o.value=String(Z)),o&&(o.style.setProperty("--slider-color",j),o.style.background=`linear-gradient(90deg, ${j} ${oe}%, var(--ring-track) ${oe}%)`),c&&(Q&&(c.value=ee?H(t.goalAmount):""),c.classList.toggle("ob-money-input--pale",!ee),c.style.color=ee?j:""),f&&(f.classList.toggle("ob-money-prefix--pale",!ee),f.style.color=ee?j:""),se()};o==null||o.addEventListener("input",()=>{t.goalAmount=Number(o.value)||0,ie(!0)}),c==null||c.addEventListener("input",()=>{t.goalAmount=G(c.value),c.value=t.goalAmount>0?H(t.goalAmount):"",ie(!1)}),B==null||B.addEventListener("input",()=>{t.studyAmount=G(B.value),B.value=t.studyAmount>0?H(t.studyAmount):"",se()}),(M=e.querySelector("#ob-goal-name"))==null||M.addEventListener("input",Q=>{t.goalName=Q.target.value}),F==null||F.addEventListener("input",()=>{t.goalMonths=Math.min(120,Math.max(1,Number(F.value)||1)),se()}),e.querySelectorAll("[data-goal-img]").forEach(Q=>{Q.addEventListener("click",()=>{t.goalImage=Q.dataset.goalImg,w()})})}if(t.step===10){e.querySelectorAll("[data-stop-plan-click]").forEach(c=>{c.addEventListener("click",f=>f.stopPropagation())}),e.querySelectorAll("[data-plan-pick]").forEach(c=>{c.addEventListener("click",()=>{var S;const f=c.dataset.planPick;if(f==="julifor3d"&&G(t.julifor3dEstimate)<=0){U("Escribe tu ganancia mensual estimada de Julifor3D para elegir este plan"),(S=e.querySelector("#ob-j3d-estimate"))==null||S.focus();return}t.selectedPlan=f,w()})});const o=e.querySelector("#ob-j3d-estimate");o==null||o.addEventListener("input",()=>{const c=G(o.value);t.julifor3dEstimate=c>0?String(c):"",c>0?t.selectedPlan="julifor3d":t.selectedPlan==="julifor3d"&&(t.selectedPlan="balanced"),w();const f=e.querySelector("#ob-j3d-estimate");if(f){f.focus();const S=f.value.length;f.setSelectionRange(S,S)}})}};w()}function qt(e){if(!e.cdt_maturity_date)return{text:"Sin vencimiento · 30 días",isAlert:!1};const a=gt(e.cdt_maturity_date),t=ne(e.cdt_maturity_date);return a<0?{text:`Venció el ${t}`,isAlert:!0}:a===0?{text:`Vence hoy (${t})`,isAlert:!0}:{text:`Vence ${t} (${a}d)`,isAlert:!1}}function fs(e){if(e.type==="credit_card"){const a=Number(e.credit_limit)||0,t=Math.max(0,-(Number(e.balance)||0)),n=Math.max(0,a-t);return a>0?`Disp: ${C(n)}`:""}if(e.type==="cdt"){const a=qt(e);return`${e.cdt_rate?`${e.cdt_rate}% E.A. · `:""}${a.text}`}return""}function We(e,{cdtAccount:a,accounts:t,onSaved:n,setCloseOverlay:s}){var $,y;const i=t.filter(l=>l.type!=="cdt"&&l.type!=="credit_card");if(i.length===0){U("No hay cuentas disponibles para transferir al CDT");return}e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const d=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",s==null||s(null)};s==null||s(d);const m=W(),u=ae(m,30),v=(i.find(l=>/bancolombia/i.test(l.name))||i[0]).id;e.innerHTML=`
    <div class="sheet-backdrop" data-cdt-close>
      <div class="sheet" data-cdt-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Aporte a ${a.name}</h2>
          <button class="icon-btn" data-cdt-close aria-label="Cerrar">${x("x",{size:18})}</button>
        </div>

        <div class="field">
          <label>Cuenta de origen</label>
          <select id="cdt-from" class="input">
            ${i.map(l=>`<option value="${l.id}" ${l.id===v?"selected":""}>${l.name} (${C(l.balance)})</option>`).join("")}
          </select>
        </div>

        <div class="field">
          <label>Valor del aporte (COP$)</label>
          <input id="cdt-amt" class="input" type="text" inputmode="numeric" placeholder="Ej: 500.000" />
        </div>

        <div class="field-grid">
          <div class="field">
            <label>Fecha del aporte</label>
            <input id="cdt-date" class="input" type="date" value="${m}" />
          </div>
          <div class="field">
            <label>Próximo vencimiento</label>
            <input id="cdt-mat" class="input" type="date" value="${u}" />
          </div>
        </div>

        <div class="field">
          <label>Tasa % E.A. actual (opcional)</label>
          <input id="cdt-rate" class="input" type="number" inputmode="decimal" step="0.01" placeholder="Ej: 9.5" value="${a.cdt_rate??""}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-cdt-close>Cancelar</button>
          <button class="btn btn--primary" id="cdt-save">${x("check",{size:17})} Registrar aporte</button>
        </div>
      </div>
    </div>
  `,e.querySelectorAll("[data-cdt-close]").forEach(l=>l.addEventListener("click",d)),($=e.querySelector("[data-cdt-stop]"))==null||$.addEventListener("click",l=>l.stopPropagation());const _=e.querySelector("#cdt-amt");_==null||_.addEventListener("input",()=>{const l=G(_.value);_.value=l>0?H(l):""});const p=e.querySelector("#cdt-date"),b=e.querySelector("#cdt-mat");p==null||p.addEventListener("change",()=>{b&&p.value&&(b.value=ae(p.value,30))}),(y=e.querySelector("#cdt-save"))==null||y.addEventListener("click",async()=>{var A,k;const l=G(_==null?void 0:_.value);if(l<=0){U("Ingresa un valor mayor a COP$0"),_==null||_.focus();return}const h=(A=e.querySelector("#cdt-from"))==null?void 0:A.value,w=(p==null?void 0:p.value)||m,q=(b==null?void 0:b.value)||ae(w,30),g=(k=e.querySelector("#cdt-rate"))==null?void 0:k.value;await ca({fromAccountId:h,cdtAccountId:a.id,amount:l,date:w,newRate:g,newMaturityDate:q,note:`Aporte a ${a.name}`}),d(),U(`Aporte registrado · Vence ${ne(q)}`),await(n==null?void 0:n())})}function Ye(e,{cdtAccount:a,onSaved:t,setCloseOverlay:n}){var m,u;e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const s=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",n==null||n(null)};n==null||n(s);const i=W();e.innerHTML=`
    <div class="sheet-backdrop" data-yld-close>
      <div class="sheet" data-yld-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Rendimientos · ${a.name}</h2>
          <button class="icon-btn" data-yld-close aria-label="Cerrar">${x("x",{size:18})}</button>
        </div>

        <div class="field">
          <label>Rendimientos recibidos (COP$)</label>
          <input id="yld-amt" class="input" type="text" inputmode="numeric" placeholder="Ej: 18.500" />
        </div>

        <div class="field">
          <label>Fecha</label>
          <input id="yld-date" class="input" type="date" value="${i}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-yld-close>Cancelar</button>
          <button class="btn btn--income" id="yld-save">${x("check",{size:17})} Guardar rendimientos</button>
        </div>
      </div>
    </div>
  `,e.querySelectorAll("[data-yld-close]").forEach(v=>v.addEventListener("click",s)),(m=e.querySelector("[data-yld-stop]"))==null||m.addEventListener("click",v=>v.stopPropagation());const d=e.querySelector("#yld-amt");d==null||d.addEventListener("input",()=>{const v=G(d.value);d.value=v>0?H(v):""}),(u=e.querySelector("#yld-save"))==null||u.addEventListener("click",async()=>{var p;const v=G(d==null?void 0:d.value);if(v<=0){U("Ingresa un valor mayor a COP$0"),d==null||d.focus();return}const _=((p=e.querySelector("#yld-date"))==null?void 0:p.value)||i;await en({cdtAccountId:a.id,amount:v,date:_,note:`Rendimientos ${a.name}`}),s(),U("Rendimientos sumados al CDT"),await(t==null?void 0:t())})}function hs(e,{accounts:a,onSaved:t,setCloseOverlay:n}){var p,b;const s=a.filter($=>$.type!=="credit_card");if(s.length===0||a.length<2){U("Necesitas al menos dos cuentas para transferir");return}e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const i=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",n==null||n(null)};n==null||n(i);const d=W(),u=(s.find($=>/bancolombia/i.test($.name))||s[0]).id,v=(a.find($=>$.id!==u)||a[0]).id;e.innerHTML=`
    <div class="sheet-backdrop" data-tr-close>
      <div class="sheet" data-tr-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Transferir entre cuentas</h2>
          <button class="icon-btn" data-tr-close aria-label="Cerrar">${x("x",{size:18})}</button>
        </div>

        <div class="field">
          <label>Desde (cuenta origen)</label>
          <select id="tr-from" class="input">
            ${s.map($=>`<option value="${$.id}" ${$.id===u?"selected":""}>${$.name} (${C($.balance)})</option>`).join("")}
          </select>
        </div>

        <div class="field">
          <label>Hacia (cuenta destino)</label>
          <select id="tr-to" class="input">
            ${a.map($=>`<option value="${$.id}" ${$.id===v?"selected":""}>${$.name} (${C($.balance)})</option>`).join("")}
          </select>
        </div>

        <div class="field">
          <label>Valor (COP$)</label>
          <input id="tr-amt" class="input" type="text" inputmode="numeric" placeholder="0" />
        </div>

        <div class="field">
          <label>Fecha</label>
          <input id="tr-date" class="input" type="date" value="${d}" />
        </div>

        <div class="field">
          <label>Nota (opcional)</label>
          <input id="tr-note" class="input" type="text" placeholder="Ej: Pago tarjeta, aporte CDT..." />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-tr-close>Cancelar</button>
          <button class="btn btn--primary" id="tr-save">${x("check",{size:17})} Transferir</button>
        </div>
      </div>
    </div>
  `,e.querySelectorAll("[data-tr-close]").forEach($=>$.addEventListener("click",i)),(p=e.querySelector("[data-tr-stop]"))==null||p.addEventListener("click",$=>$.stopPropagation());const _=e.querySelector("#tr-amt");_==null||_.addEventListener("input",()=>{const $=G(_.value);_.value=$>0?H($):""}),(b=e.querySelector("#tr-save"))==null||b.addEventListener("click",async()=>{var g,A,k,r;const $=(g=e.querySelector("#tr-from"))==null?void 0:g.value,y=(A=e.querySelector("#tr-to"))==null?void 0:A.value,l=G(_==null?void 0:_.value),h=((k=e.querySelector("#tr-date"))==null?void 0:k.value)||d,w=(((r=e.querySelector("#tr-note"))==null?void 0:r.value)||"").trim();if($===y){U("Elige cuentas diferentes para origen y destino");return}if(l<=0){U("Ingresa un valor mayor a COP$0");return}const q=a.find(N=>N.id===y);(q==null?void 0:q.type)==="cdt"?await ca({fromAccountId:$,cdtAccountId:y,amount:l,date:h,note:w||`Aporte a ${q.name}`}):await Se({type:"transfer",amount:l,account_id:$,to_account_id:y,date:h,note:w||((q==null?void 0:q.type)==="credit_card"?`Pago ${q.name}`:"Transferencia"),is_business:0}),i(),U("Transferencia registrada"),await(t==null?void 0:t())})}function _s(e,{acc:a,accounts:t,onSaved:n,setCloseOverlay:s}){var _,p;e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const i=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",s==null||s(null)};if(s==null||s(i),a.type==="cdt"){const b=qt(a);let $=!1;const y=()=>{var h,w,q,g,A,k,r;e.innerHTML=`
        <div class="sheet-backdrop" data-acc-close>
          <div class="sheet" data-acc-stop>
            <div class="sheet-header">
              <h2 class="sheet-title">${a.name}</h2>
              <button class="icon-btn" data-acc-close aria-label="Cerrar">${x("x",{size:18})}</button>
            </div>

            <div class="kpi-pair">
              <div class="kpi-box">
                <div class="kpi-box__label">Saldo en CDT</div>
                <div class="kpi-box__value">${C(a.balance)}</div>
              </div>
              <div class="kpi-box">
                <div class="kpi-box__label">Plazo / Tasa</div>
                <div class="kpi-box__value" style="font-size:0.9rem;">30 días · ${a.cdt_rate?`${a.cdt_rate}%`:"Sin tasa"}</div>
              </div>
            </div>

            <div class="card card--subtle" style="font-size:0.82rem;border-color:${b.isAlert?"var(--danger-border)":"var(--border)"};color:${b.isAlert?"var(--danger)":"var(--text-secondary)"};">
              <strong>Próximo vencimiento:</strong> ${b.text}
            </div>

            <div class="quick-actions">
              <button class="btn btn--primary" id="acc-cdt-contrib">${x("plus",{size:16})} Aporte al CDT</button>
              <button class="btn btn--income" id="acc-cdt-yield">${x("trending",{size:16})} Rendimientos</button>
            </div>

            <div class="section-header">
              <h3 class="section-title">Editar datos del CDT</h3>
              <span class="section-meta">30 días</span>
            </div>

            <div class="field">
              <label>Nombre del CDT</label>
              <input id="edit-cdt-name" class="input" type="text" value="${a.name.replace(/"/g,"&quot;")}" />
            </div>

            <div class="field-grid">
              <div class="field">
                <label>Tasa % E.A.</label>
                <input id="edit-cdt-rate" class="input" type="number" inputmode="decimal" step="0.01" value="${a.cdt_rate??""}" />
              </div>
              <div class="field">
                <label>Fecha vencimiento</label>
                <input id="edit-cdt-mat" class="input" type="date" value="${a.cdt_maturity_date||""}" />
              </div>
            </div>

            <div class="field">
              <label>Ajuste manual de saldo (COP$)</label>
              <input id="edit-cdt-bal" class="input" type="text" inputmode="numeric" value="${a.balance?H(a.balance):""}" />
            </div>

            <button class="btn btn--primary btn--block" id="acc-cdt-save" style="margin-bottom:10px;">
              ${x("check",{size:17})} Guardar cambios
            </button>

            ${$?`<div class="card card--subtle" style="border-color:var(--danger-border);margin-bottom:0;">
                    <div style="font-size:0.82rem;color:var(--danger);font-weight:700;margin-bottom:8px;">
                      ¿Seguro que deseas eliminar "${a.name}"?
                    </div>
                    <div class="quick-actions" style="margin-bottom:0;">
                      <button class="btn btn--soft" id="acc-cdt-del-cancel">Cancelar</button>
                      <button class="btn btn--danger" id="acc-cdt-del-confirm">Sí, eliminar</button>
                    </div>
                  </div>`:`<button class="btn btn--danger-outline btn--block" id="acc-cdt-del-ask">
                    ${x("trash",{size:16})} Eliminar CDT
                  </button>`}
          </div>
        </div>
      `,e.querySelectorAll("[data-acc-close]").forEach(N=>N.addEventListener("click",i)),(h=e.querySelector("[data-acc-stop]"))==null||h.addEventListener("click",N=>N.stopPropagation());const l=e.querySelector("#edit-cdt-bal");l==null||l.addEventListener("input",()=>{const N=G(l.value);l.value=N>0?H(N):""}),(w=e.querySelector("#acc-cdt-contrib"))==null||w.addEventListener("click",()=>{We(e,{cdtAccount:a,accounts:t,onSaved:n,setCloseOverlay:s})}),(q=e.querySelector("#acc-cdt-yield"))==null||q.addEventListener("click",()=>{Ye(e,{cdtAccount:a,onSaved:n,setCloseOverlay:s})}),(g=e.querySelector("#acc-cdt-save"))==null||g.addEventListener("click",async()=>{var E,M,o;const N=(((E=e.querySelector("#edit-cdt-name"))==null?void 0:E.value)||"").trim()||a.name,T=G(l==null?void 0:l.value),P=(M=e.querySelector("#edit-cdt-rate"))==null?void 0:M.value,L=((o=e.querySelector("#edit-cdt-mat"))==null?void 0:o.value)||null;await Re(a.id,{name:N,balance:T,cdt_opened:T>0||L?1:0,cdt_rate:P!==""?Number(P):null,cdt_maturity_date:L}),i(),U("CDT actualizado"),await(n==null?void 0:n())}),(A=e.querySelector("#acc-cdt-del-ask"))==null||A.addEventListener("click",()=>{$=!0,y()}),(k=e.querySelector("#acc-cdt-del-cancel"))==null||k.addEventListener("click",()=>{$=!1,y()}),(r=e.querySelector("#acc-cdt-del-confirm"))==null||r.addEventListener("click",async()=>{await Wa(a.id),i(),U("CDT eliminado"),await(n==null?void 0:n())})};y();return}const d=a.type==="credit_card",m=Number(a.credit_limit)||0,u=Math.max(0,-(Number(a.balance)||0)),v=Math.max(0,m-u);if(e.innerHTML=`
    <div class="sheet-backdrop" data-acc-close>
      <div class="sheet" data-acc-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Editar ${a.name}</h2>
          <button class="icon-btn" data-acc-close aria-label="Cerrar">${x("x",{size:18})}</button>
        </div>

        <div class="field">
          <label>Nombre</label>
          <input id="edit-acc-name" class="input" type="text" value="${a.name.replace(/"/g,"&quot;")}" />
        </div>

        ${d?`
          <div class="field-grid">
            <div class="field">
              <label>Cupo total (COP$)</label>
              <input id="edit-tc-limit" class="input" type="text" inputmode="numeric" value="${m?H(m):""}" />
            </div>
            <div class="field">
              <label>Cupo disponible (COP$)</label>
              <input id="edit-tc-avail" class="input" type="text" inputmode="numeric" value="${v?H(v):""}" />
            </div>
          </div>
          <div class="kpi-box" style="margin-bottom:10px;display:flex;justify-content:space-between;">
            <span class="kpi-box__label">Deuda (total − disponible)</span>
            <strong id="edit-tc-debt" style="color:var(--danger);">${C(u)}</strong>
          </div>
        `:`
          <div class="field">
            <label>Saldo actual (COP$)</label>
            <input id="edit-acc-bal" class="input" type="text" inputmode="numeric" value="${a.balance?H(a.balance):""}" />
          </div>
        `}

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-acc-close>Cancelar</button>
          <button class="btn btn--primary" id="edit-acc-save">${x("check",{size:17})} Guardar</button>
        </div>
      </div>
    </div>
  `,e.querySelectorAll("[data-acc-close]").forEach(b=>b.addEventListener("click",i)),(_=e.querySelector("[data-acc-stop]"))==null||_.addEventListener("click",b=>b.stopPropagation()),d){const b=e.querySelector("#edit-tc-limit"),$=e.querySelector("#edit-tc-avail"),y=e.querySelector("#edit-tc-debt"),l=()=>{const h=G(b==null?void 0:b.value),w=G($==null?void 0:$.value);b&&(b.value=h>0?H(h):""),$&&($.value=w>0?H(w):""),y&&(y.textContent=C(Math.max(0,h-w)))};b==null||b.addEventListener("input",l),$==null||$.addEventListener("input",l)}else{const b=e.querySelector("#edit-acc-bal");b==null||b.addEventListener("input",()=>{const $=G(b.value);b.value=$>0?H($):""})}(p=e.querySelector("#edit-acc-save"))==null||p.addEventListener("click",async()=>{var $,y,l,h;const b=((($=e.querySelector("#edit-acc-name"))==null?void 0:$.value)||"").trim();if(!b){U("Escribe un nombre de cuenta");return}if(d){const w=G((y=e.querySelector("#edit-tc-limit"))==null?void 0:y.value),q=G((l=e.querySelector("#edit-tc-avail"))==null?void 0:l.value);if(q>w){U("El cupo disponible no puede ser mayor que el cupo total");return}await Re(a.id,{name:b,credit_limit:w,balance:-Math.max(0,w-q)})}else{const w=G((h=e.querySelector("#edit-acc-bal"))==null?void 0:h.value);await Re(a.id,{name:b,balance:w})}i(),U("Cuenta actualizada"),await(n==null?void 0:n())})}function Es(e,{onSaved:a,setCloseOverlay:t}){e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const n=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",t==null||t(null)};t==null||t(n);let s="bank",i="";const d=ae(W(),30),m=()=>{var p,b,$;const u=s==="credit_card",v=s==="cdt",_=v?"Ej: CDT Negocio, CDT Estudio...":u?"Ej: Tarjeta Nu, Bancolombia...":"Ej: Daviplata, Nu, Lulo...";if(e.innerHTML=`
      <div class="sheet-backdrop" data-addacc-close>
        <div class="sheet" data-addacc-stop>
          <div class="sheet-header">
            <h2 class="sheet-title">Nueva cuenta</h2>
            <button class="icon-btn" data-addacc-close aria-label="Cerrar">${x("x",{size:18})}</button>
          </div>

          <div class="field">
            <label>Tipo</label>
            <select id="new-acc-type" class="input">
              <option value="bank" ${s==="bank"?"selected":""}>Cuenta bancaria</option>
              <option value="wallet" ${s==="wallet"?"selected":""}>Billetera digital</option>
              <option value="credit_card" ${s==="credit_card"?"selected":""}>Tarjeta</option>
              <option value="cdt" ${s==="cdt"?"selected":""}>CDT</option>
            </select>
          </div>

          <div class="field">
            <label>Nombre</label>
            <input id="new-acc-name" class="input" type="text" placeholder="${_}" value="${i.replace(/"/g,"&quot;")}" />
          </div>

          ${u?`
            <div class="field-grid">
              <div class="field">
                <label>Cupo total (COP$)</label>
                <input id="new-tc-limit" class="input" type="text" inputmode="numeric" placeholder="0" />
              </div>
              <div class="field">
                <label>Cupo disponible (COP$)</label>
                <input id="new-tc-avail" class="input" type="text" inputmode="numeric" placeholder="0" />
              </div>
            </div>
            <div class="kpi-box" style="margin-bottom:10px;display:flex;justify-content:space-between;">
              <span class="kpi-box__label">Deuda (total − disponible)</span>
              <strong id="new-tc-debt" style="color:var(--danger);">COP$0</strong>
            </div>
          `:v?`
            <div class="field">
              <label>Monto en el CDT (COP$)</label>
              <input id="new-acc-bal" class="input" type="text" inputmode="numeric" placeholder="Ej: 500.000" />
            </div>
            <div class="field-grid">
              <div class="field">
                <label>Tasa % E.A. (opcional)</label>
                <input id="new-cdt-rate" class="input" type="number" inputmode="decimal" step="0.01" placeholder="Ej: 9.5" />
              </div>
              <div class="field">
                <label>Vencimiento (30 días)</label>
                <input id="new-cdt-mat" class="input" type="date" value="${d}" />
              </div>
            </div>
          `:`
            <div class="field">
              <label>Saldo inicial (COP$)</label>
              <input id="new-acc-bal" class="input" type="text" inputmode="numeric" placeholder="0" />
            </div>
          `}

          <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
            <button class="btn btn--soft" data-addacc-close>Cancelar</button>
            <button class="btn btn--primary" id="new-acc-save">${x("check",{size:17})} Agregar</button>
          </div>
        </div>
      </div>
    `,e.querySelectorAll("[data-addacc-close]").forEach(y=>y.addEventListener("click",n)),(p=e.querySelector("[data-addacc-stop]"))==null||p.addEventListener("click",y=>y.stopPropagation()),(b=e.querySelector("#new-acc-type"))==null||b.addEventListener("change",y=>{var l;i=((l=e.querySelector("#new-acc-name"))==null?void 0:l.value)||"",s=y.target.value,m()}),u){const y=e.querySelector("#new-tc-limit"),l=e.querySelector("#new-tc-avail"),h=e.querySelector("#new-tc-debt"),w=()=>{const q=G(y==null?void 0:y.value),g=G(l==null?void 0:l.value);y&&(y.value=q>0?H(q):""),l&&(l.value=g>0?H(g):""),h&&(h.textContent=C(Math.max(0,q-g)))};y==null||y.addEventListener("input",w),l==null||l.addEventListener("input",w)}else{const y=e.querySelector("#new-acc-bal");y==null||y.addEventListener("input",()=>{const l=G(y.value);y.value=l>0?H(l):""})}($=e.querySelector("#new-acc-save"))==null||$.addEventListener("click",async()=>{var l,h,w,q,g,A,k;const y=(((l=e.querySelector("#new-acc-name"))==null?void 0:l.value)||"").trim();if(!y){U("Escribe un nombre para la cuenta");return}if(u){const r=G((h=e.querySelector("#new-tc-limit"))==null?void 0:h.value),N=G((w=e.querySelector("#new-tc-avail"))==null?void 0:w.value);if(N>r){U("El cupo disponible no puede ser mayor que el cupo total");return}await ot({name:y,type:"credit_card",balance:-Math.max(0,r-N),credit_limit:r,tag:"Tarjeta",color:"#1B4FD8",gradient:"linear-gradient(135deg, #0A2563 0%, #1B4FD8 75%, #E11D48 150%)"})}else if(v){const r=G((q=e.querySelector("#new-acc-bal"))==null?void 0:q.value),N=(g=e.querySelector("#new-cdt-rate"))==null?void 0:g.value,T=((A=e.querySelector("#new-cdt-mat"))==null?void 0:A.value)||d;await ot({name:y,type:"cdt",balance:r,tag:"CDT 30d",color:"#0D8088",gradient:"linear-gradient(135deg, #094D5C 0%, #1496A6 100%)",cdt_opened:1,cdt_term_months:1,cdt_rate:N!==""?Number(N):null,cdt_maturity_date:T})}else{const r=G((k=e.querySelector("#new-acc-bal"))==null?void 0:k.value);await ot({name:y,type:s,balance:r,tag:{bank:"Banco",wallet:"Billetera"}[s]||"Cuenta",gradient:"linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)"})}n(),U(v?"CDT agregado":u?"Tarjeta agregada":"Cuenta agregada"),await(a==null?void 0:a())})};m()}async function va(e,{openSettings:a,overlayRoot:t,setCloseOverlay:n,resyncNotifications:s}){var p,b,$;const i=await ze(),d=async()=>{await(s==null?void 0:s()),await va(e,{openSettings:a,overlayRoot:t,setCloseOverlay:n,resyncNotifications:s})},m=i.reduce((y,l)=>y+(Number(l.balance)||0),0),u=i.filter(y=>y.type==="cdt").reduce((y,l)=>y+Math.max(0,Number(l.balance)||0),0),v=m-u,_=i.map(y=>{const l=ya(y.name),h=l?`<img src="${l}" alt="${y.name}" style="width:24px;height:24px;border-radius:6px;object-fit:contain;background:#fff;padding:2px;" />`:`<span class="bank-card__tag">${y.tag||y.type}</span>`,w=y.gradient||"linear-gradient(135deg, #1E293B 0%, #334155 100%)",q=y.type==="cdt"&&qt(y).isAlert,g=fs(y);return`
        <button class="bank-card" style="background:${w};text-align:left;${q?"box-shadow:0 0 0 2.5px var(--danger);":""}" data-account="${y.id}">
          <div class="bank-card__top">
            <div class="bank-card__name">${y.name}</div>
            ${h}
          </div>
          <div>
            <div class="bank-card__balance">${C(y.balance)}</div>
            ${g?`<div class="bank-card__meta">${g}</div>`:""}
          </div>
        </button>
      `}).join("");e.innerHTML=`
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Cuentas</h1>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${x("settings",{size:11,strokeWidth:2.5})}</span>
        </button>
      </div>

      <div class="hero-total hero-total--with-action">
        <div>
          <div class="hero-total__label">Patrimonio total</div>
          <div class="hero-total__amount">${C(m)}</div>
        </div>
        <button type="button" class="hero-transfer-btn" data-action="open-transfer">
          ${x("movements",{size:16})}
          <span>Transferir</span>
        </button>
      </div>

      <div class="kpi-pair">
        <div class="kpi-box">
          <div class="kpi-box__label">Disponible</div>
          <div class="kpi-box__value" style="color:var(--cat-income);">${C(v)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">CDT</div>
          <div class="kpi-box__value" style="color:var(--accent-text);">${C(u)}</div>
        </div>
      </div>

      <div class="accounts-grid">
        ${_}
        <button class="bank-card bank-card--add" data-action="add-account">
          ${x("plus",{size:22})}
          <span style="font-size:0.84rem;font-weight:700;">Agregar cuenta</span>
        </button>
      </div>
    </section>
  `,(p=e.querySelector('[data-action="open-settings"]'))==null||p.addEventListener("click",a),(b=e.querySelector('[data-action="add-account"]'))==null||b.addEventListener("click",()=>{Es(t,{onSaved:d,setCloseOverlay:n})}),($=e.querySelector('[data-action="open-transfer"]'))==null||$.addEventListener("click",()=>{hs(t,{accounts:i,onSaved:d,setCloseOverlay:n})}),e.querySelectorAll("[data-account]").forEach(y=>{y.addEventListener("click",()=>{const l=i.find(h=>h.id===y.dataset.account);l&&_s(t,{acc:l,accounts:i,onSaved:d,setCloseOverlay:n})})})}const Yt=new Date,z={year:Yt.getFullYear(),month:Yt.getMonth(),subTab:"movimientos"};function _t(e){if(!e)return"";const[,a,t]=String(e).split("-").map(Number);return!a||!t?e:tt(a-1,t)}function $s(e){const a=je(z.year,z.month,-1),t=je(z.year,z.month,1);return`
    <div class="top-bar">
      <div class="top-bar__brand">
        <h1 class="top-bar__title">JFinanzas</h1>
        <span class="top-bar__subtitle">100% offline · Finanzas personales</span>
      </div>
      <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
        <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
        <span class="avatar-btn__gear">${x("settings",{size:11,strokeWidth:2.5})}</span>
      </button>
    </div>

    <div class="month-switcher" role="group" aria-label="Selector de mes">
      <button class="month-btn month-btn--prev" data-action="month-prev">${Pe(a.year,a.month)}</button>
      <div class="month-btn month-btn--current">${Pe(z.year,z.month)}</div>
      <button class="month-btn month-btn--next" data-action="month-next">${Pe(t.year,t.month)}</button>
    </div>

    <div class="segmented segmented--four" role="tablist">
      <button class="segmented__btn ${z.subTab==="calendario"?"is-active":""}" data-subtab="calendario" role="tab">
        ${x("calendar",{size:16})}
        <span>Calendario</span>
      </button>
      <button class="segmented__btn ${z.subTab==="movimientos"?"is-active":""}" data-subtab="movimientos" role="tab">
        ${x("list",{size:16})}
        <span>Movimientos</span>
      </button>
      <button class="segmented__btn ${z.subTab==="proximos"?"is-active":""}" data-subtab="proximos" role="tab">
        ${x("clock",{size:16})}
        <span>Próximos</span>
        ${e>0?`<span class="seg-count-badge">${e}</span>`:""}
      </button>
      <button class="segmented__btn ${z.subTab==="presupuesto"?"is-active":""}" data-subtab="presupuesto" role="tab">
        ${x("pie",{size:16})}
        <span>Presupuesto</span>
      </button>
    </div>
  `}function ws(e,a,t,n,s,i,d){const m=new Map(i.map(r=>[r.id,r])),u=new Map(d.map(r=>[r.id,r])),v=`${e}-${String(a+1).padStart(2,"0")}`,_=new Date,p=_.getFullYear()===e&&_.getMonth()===a,b=e<_.getFullYear()||e===_.getFullYear()&&a<_.getMonth(),$=e>_.getFullYear()||e===_.getFullYear()&&a>_.getMonth(),y=_.getDate(),l=[],h=[],w=[],q=[];for(const r of n){if(r.is_business)continue;const N=m.get(r.category_id)||{name:"Movimiento",color:"#64748B",icon:"wallet"},T=u.get(r.account_id),P=r.to_account_id?u.get(r.to_account_id):null,L=Number(String(r.date||"").split("-")[2])||1,E=_t(r.date),M=r.scheduled_date?_t(r.scheduled_date):null;let o=T?T.name:"Cuenta";r.type==="transfer"?o=`Transferencia: ${(T==null?void 0:T.name)||"Origen"} → ${(P==null?void 0:P.name)||"Destino"}`:r.type==="expense"&&(T==null?void 0:T.type)==="credit_card"?o=`${T.name} · Gasto con tarjeta (aumenta deuda)`:r.type==="income"?o=`${(T==null?void 0:T.name)||"Cuenta"} · Recibido el ${E}`:o=`${(T==null?void 0:T.name)||"Cuenta"} · Pagado el ${E}`,M&&(o+=r.scheduled_date!==r.date?` · Programado: ${M}`:" · Programado para ese día"),l.push({id:r.id,txRecord:r,categoryId:r.category_id,kind:"registered",type:r.type,day:L,isoDate:r.date,title:r.note||N.name,detail:o,amount:r.type==="income"?Math.abs(r.amount):r.type==="expense"?-Math.abs(r.amount):Math.abs(r.amount),icon:r.type==="transfer"?"movements":N.icon,color:r.type==="transfer"?"#1864EB":N.color,overdue:!1,isFuture:!1})}const g=r=>{$||p&&r.day>y?w.push({...r,isFuture:!0,overdue:!1}):h.push({...r,isFuture:!1})};for(const r of t){const N=m.get(r.category_id)||{name:r.name,color:"#64748B",icon:"wallet"};if(r.frequency==="weekly"){const P=Math.round(Number(r.weekly_base)||Number(r.amount)/4.33),L=Number(r.weekday)||1,E=xt(e,a,L);for(const M of E){const o=me(e,a,M),c=`${r.id}::${o}`;if(s.has(c))continue;const f=p&&M===y,S=r.type==="expense"&&(b||p&&M<=y);g({id:`${r.id}_${o}`,plannedItem:r,plannedPeriod:o,categoryId:r.category_id,kind:r.type==="income"?"pending_income":"pending_expense",type:r.type,day:M,isoDate:o,title:r.name,detail:f?`Semanal (${Te(L)}) · Programado hoy`:S?`Semanal (${Te(L)}) · Vencido sin marcar`:`Semanal (${Te(L)}) · Programado`,amount:r.type==="income"?Math.abs(P):-Math.abs(P),icon:N.icon,color:N.color,overdue:S})}continue}const T=`${r.id}::${v}`;if(!s.has(T))if(r.pay_day!==null&&r.pay_day!==void 0&&r.pay_day!==""){const P=Lt(e,a,Number(r.pay_day)),L=me(e,a,P),E=r.type==="expense",M=p&&P===y,o=E&&(b||p&&P<=y);g({id:`${r.id}_${v}`,plannedItem:r,plannedPeriod:v,categoryId:r.category_id,kind:r.type==="income"?"pending_income":"pending_expense",type:r.type,day:P,isoDate:L,title:r.name,detail:r.type==="income"?M?"Día de pago · Pendiente por recibir":"Ingreso programado pendiente":M?"Vence hoy · Sin marcar":o?"Vencido · Sin marcar":"Pago programado pendiente",amount:r.type==="income"?Math.abs(r.amount):-Math.abs(r.amount),icon:N.icon,color:N.color,overdue:o})}else q.push({id:`${r.id}_${v}`,plannedItem:r,plannedPeriod:v,categoryId:r.category_id,kind:r.type==="income"?"pending_income":"pending_expense",type:r.type,day:null,isoDate:p?W():me(e,a,1),title:r.name,detail:"Planeado mensual · Sin fecha fija",amount:r.type==="income"?Math.abs(r.amount):-Math.abs(r.amount),icon:N.icon,color:N.color,overdue:!1})}for(const r of d){if(r.type!=="cdt"||!r.cdt_maturity_date)continue;const[N,T,P]=String(r.cdt_maturity_date).split("-").map(Number);if(N===e&&T-1===a&&P){const L=p&&P===y,E=b||p&&P<=y;g({id:`cdt_mat_${r.id}_${r.cdt_maturity_date}`,cdtAccount:r,kind:"cdt_maturity",type:"transfer",day:P,isoDate:r.cdt_maturity_date,title:`Vencimiento ${r.name}`,detail:L?"Vence hoy · Renovar y registrar rendimientos":E?"Vencido · Renovar CDT y registrar rendimientos":"Vencimiento real 30 días · Renovar CDT",amount:Math.max(0,Number(r.balance)||0),icon:"landmark",color:r.color||"#0D8088",overdue:E})}}const A=[...l,...h,...w],k=[...h,...w,...q].filter(r=>r.kind==="pending_expense"||r.kind==="pending_income");return{registeredItems:l,pendingDueOrOverdue:h,upcomingItems:w,undatedPlanned:q,allCalendarItems:A,allPendingSettleable:k,catMap:m,accMap:u,isCurrentMonth:p,todayDay:y}}function fa(e,a){var _;const t=e.day?` · ${tt(a,e.day)}`:"",n=(e.kind==="pending_expense"||e.kind==="cdt_maturity")&&e.overdue,s=e.kind==="pending_income",i=n?"tx-item tx-item--alert":s?"tx-item tx-item--pending-income":"tx-item",d=e.type==="income"?"tx-amount tx-amount--income":n?"tx-amount tx-amount--danger":"tx-amount tx-amount--expense";let m="";e.kind==="pending_expense"?m=`<button class="btn ${n?"btn--danger":"btn--soft"} btn--sm" data-settle-id="${e.id}">Marcar como pagado</button>`:e.kind==="pending_income"?m=`<button class="btn btn--income btn--sm" data-settle-id="${e.id}">Marcar como recibido</button>`:e.kind==="cdt_maturity"&&(m=`
      <div style="display:flex;gap:4px;">
        <button class="btn btn--primary btn--sm" data-cdt-quick-contrib="${e.cdtAccount.id}">Aporte</button>
        <button class="btn btn--income btn--sm" data-cdt-quick-yield="${e.cdtAccount.id}">Rend.</button>
      </div>
    `);const u=e.kind==="registered"&&e.type!=="transfer"?`data-edit-tx="${e.id}" style="cursor:pointer;"`:"",v=e.categoryId==="transport"||((_=e.plannedItem)==null?void 0:_.category_id)==="transport";return`
    <div class="${i}" ${u}>
      <div class="tx-icon" style="background: ${e.color};">${x(e.icon,{size:20})}</div>
      <div class="tx-body">
        <div class="tx-title">${e.title}${t}</div>
        <div class="tx-sub ${n?"tx-sub--danger":""}">${e.detail}</div>
        ${v?'<button type="button" class="day-group__badge day-group__badge--accent" data-open-moto-shortcut style="margin-top:4px;">Abrir Mi moto →</button>':""}
      </div>
      <div class="tx-right">
        <span class="${d}">${C(e.amount,{signed:e.type==="income"})}</span>
        ${m}
      </div>
    </div>
  `}function Et(e,a,t,{direction:n="desc",emptyText:s=""}={}){if(e.length===0)return`<div class="card card--subtle" style="text-align:center;color:var(--text-secondary);font-size:0.86rem;">${s}</div>`;const i=new Date,d=i.getFullYear()===a&&i.getMonth()===t,m=i.getDate(),u=[...e].sort((p,b)=>n==="desc"?b.day-p.day:p.day-b.day),v=new Map;for(const p of u)v.has(p.day)||v.set(p.day,[]),v.get(p.day).push(p);const _=Array.from(v.entries());return n==="desc"&&d&&_.sort(([p],[b])=>p===m?-1:b===m?1:b-p),_.map(([p,b])=>{const $=tt(t,p),y=d&&p===m,l=b.some(q=>q.overdue),h=b.some(q=>q.kind!=="registered");let w="";return l?w=`<span class="day-group__badge day-group__badge--danger">${y?"Vence hoy":"Vencido"}</span>`:y?w='<span class="day-group__badge day-group__badge--accent">Hoy</span>':h&&(w='<span class="day-group__badge">Programado</span>'),`
        <div class="day-group">
          <div class="day-group__header">
            <span>${y?`Hoy · ${$}`:$}</span>
            ${w}
          </div>
          <div class="tx-list">
            ${b.map(q=>fa(q,t)).join("")}
          </div>
        </div>
      `}).join("")}function Ts(e){const{registeredItems:a,pendingDueOrOverdue:t,upcomingItems:n,isCurrentMonth:s,todayDay:i}=e,d=[...a,...t],m=s&&d.some(p=>p.day===i),u=s&&!m?`
      <div class="day-group">
        <div class="day-group__header">
          <span>Hoy · ${tt(z.month,i)}</span>
          <span class="day-group__badge day-group__badge--accent">Hoy</span>
        </div>
        <div class="card card--subtle" style="margin-bottom:0;font-size:0.82rem;color:var(--text-secondary);text-align:center;">
          Sin movimientos ni pendientes para hoy.
        </div>
      </div>
    `:"",v=Et(d,z.year,z.month,{direction:"desc",emptyText:n.length>0?`No hay movimientos anteriores todavía. Tienes <strong>${n.length} próximos pagos</strong> en la pestaña <strong>Próximos</strong>.`:"No hay movimientos registrados en este mes. Usa <strong>+ Gasto</strong> o <strong>+ Ingreso</strong>."}),_=n.length>0?`
      <button type="button" class="card card--subtle" data-subtab="proximos" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;margin-bottom:12px;">
        <span style="display:flex;align-items:center;gap:10px;">
          <span class="cat-chip" style="background:var(--accent);">${x("clock",{size:15})}</span>
          <span>
            <strong style="font-size:0.88rem;display:block;color:var(--text-primary);">Próximos pagos (${n.length})</strong>
            <span style="font-size:0.75rem;color:var(--text-secondary);">Ver pagos programados y marcarlos antes si ya pagaste</span>
          </span>
        </span>
        ${x("chevron-right",{size:18})}
      </button>
    `:"";return`
    <div class="quick-actions">
      <button class="btn btn--expense" data-action="add-expense">
        ${x("minus",{size:18})} + Gasto
      </button>
      <button class="btn btn--income" data-action="add-income">
        ${x("plus",{size:18})} + Ingreso
      </button>
    </div>

    ${_}

    <div class="section-header">
      <h2 class="section-title">Movimientos · Hoy y anteriores</h2>
      <span class="section-meta">${d.length} ítems</span>
    </div>

    ${u}
    ${v}
  `}function ks(e){const{upcomingItems:a,pendingDueOrOverdue:t}=e,n=t.filter(d=>d.overdue),s=n.length>0?`
      <div class="section-header" style="margin-top:0;">
        <h2 class="section-title" style="color:var(--danger);">Pendientes de hoy / vencidos</h2>
        <span class="section-meta">${n.length}</span>
      </div>
      ${Et(n,z.year,z.month,{direction:"asc"})}
    `:"",i=Et(a,z.year,z.month,{direction:"asc",emptyText:`No quedan próximos pagos programados en ${Pe(z.year,z.month)}.`});return`
    ${s}

    <div class="section-header">
      <h2 class="section-title">Próximos pagos · ${Pe(z.year,z.month)}</h2>
      <span class="section-meta">${a.length}</span>
    </div>

    ${i}
  `}function xs(e){const a=sa(z.year,z.month),t=Ha(z.year,z.month),n=new Date,s=n.getFullYear()===z.year&&n.getMonth()===z.month,i=n.getDate(),d={};for(const u of e.allCalendarItems)d[u.day]||(d[u.day]=[]),d[u.day].push(u);let m="";for(let u=0;u<t;u++)m+='<div class="cal-day cal-day--empty"></div>';for(let u=1;u<=a;u++){const v=d[u]||[],_=v.some($=>$.overdue),p=s&&u===i,b=v.slice(0,4).map($=>`<span class="cal-dot-icon ${$.overdue?"cal-dot-icon--danger":""}" style="background:${$.color};">${x($.icon,{size:11,strokeWidth:2.3})}</span>`).join("");m+=`
      <button class="cal-day ${p?"cal-day--today":""} ${_?"cal-day--overdue":""}" data-cal-day="${u}">
        <span class="cal-day__num">${u}</span>
        <span class="cal-day__icons">${b}</span>
      </button>
    `}return`
    <div class="card">
      <div class="cal-weekdays">
        <span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>
      </div>
      <div class="cal-grid">${m}</div>
    </div>
  `}function Ls(e,a,t,n){const s=new Map(t.map(o=>[o.id,o])),i=new Map(n.map(o=>[o.id,o])),d=a.filter(o=>!o.is_business&&o.type==="income"&&o.category_id!=="cdt_yield").reduce((o,c)=>o+Math.abs(Number(c.amount)||0),0),m=a.filter(o=>!o.is_business&&o.type==="expense"),u=m.reduce((o,c)=>o+Math.abs(Number(c.amount)||0),0),v=a.filter(o=>{var c;return!o.is_business&&o.type==="transfer"&&((c=i.get(o.to_account_id))==null?void 0:c.type)==="cdt"}).reduce((o,c)=>o+Math.abs(Number(c.amount)||0),0),_=n.reduce((o,c)=>o+(Number(c.balance)||0),0),p=e.filter(o=>o.type==="expense"),b=new Map(p.map(o=>[o.id,0])),$=new Map;for(const o of p)$.has(o.category_id)||$.set(o.category_id,[]),$.get(o.category_id).push(o);let y=0;for(const o of m){const c=Math.abs(Number(o.amount)||0);if(o.planned_item_id&&b.has(o.planned_item_id)){b.set(o.planned_item_id,b.get(o.planned_item_id)+c);continue}const f=$.get(o.category_id)||[];if(f.length===1){const S=f[0];b.set(S.id,b.get(S.id)+c);continue}if(f.length>1){const S=String(o.note||"").toLowerCase(),F=f.find(V=>S&&S.includes(String(V.name||"").toLowerCase())),I=f.find(V=>V.frequency==="monthly"&&!V.pay_day),B=F||I;if(B){b.set(B.id,b.get(B.id)+c);continue}}y+=c}const l=p.map(o=>{const c=s.get(o.category_id)||{color:"#64748B",icon:"wallet"};let f=0,S=999,F="Sin fecha fija";if(o.frequency==="weekly"){const I=Number(o.weekday)||1,B=xt(z.year,z.month,I);f=0,S=B[0]||1,F=`Semanal (${Te(I)})`}else if(o.pay_day!==null&&o.pay_day!==void 0&&o.pay_day!==""){const I=Lt(z.year,z.month,Number(o.pay_day));f=0,S=I,F=`Día ${I}`}else f=1,S=999,F="Sin fecha fija";return{id:o.id,name:o.name,subLabel:F,sortGroup:f,sortDay:S,color:c.color,icon:c.icon,planned:Math.max(0,Number(o.amount)||0),spent:b.get(o.id)||0}});l.sort((o,c)=>o.sortGroup!==c.sortGroup?o.sortGroup-c.sortGroup:o.sortDay!==c.sortDay?o.sortDay-c.sortDay:String(o.name||"").localeCompare(String(c.name||""),"es")),y>0&&l.push({id:"__unplanned__",name:"Otros gastos no planeados",subLabel:"Registrados en el mes",sortGroup:2,sortDay:1e3,color:"#64748B",icon:"wallet",planned:0,spent:y});const h=Math.max(0,_),w=l.filter(o=>o.spent>0).map(o=>({name:o.name,icon:o.icon,color:o.color,value:o.spent})),q=h+w.reduce((o,c)=>o+c.value,0),g=Math.max(1,q),A=q>0?Math.max(0,Math.min(100,Math.round(h/q*100))):0,k=80,r=2*Math.PI*k,N=[...w,...h>0?[{name:"Saldo disponible",icon:"sparkles",color:"#2E8B57",value:h}]:[]];let T=0;const P=N.map(o=>{const c=Math.min(1,o.value/g),f=Math.max(0,c*r-3),S=`<circle cx="102" cy="102" r="${k}" fill="none" stroke="${o.color}" stroke-width="18" stroke-dasharray="${f} ${r}" stroke-dashoffset="${-T}" stroke-linecap="butt" />`;return T+=c*r,S}).join("");let L=-Math.PI/2;const E=N.map(o=>{const c=Math.min(1,o.value/g),f=L+c*Math.PI;L+=c*2*Math.PI;const S=112,F=122+Math.cos(f)*S-15,I=122+Math.sin(f)*S-15;return`<div class="orbit-icon" style="left:${F.toFixed(1)}px;top:${I.toFixed(1)}px;background:${o.color};">${x(o.icon,{size:14})}</div>`}).join(""),M=l.length>0?l.map(o=>{const c=o.planned>0?Math.min(100,Math.round(o.spent/o.planned*100)):100,f=o.planned>0&&o.spent>o.planned;return`
          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name">
                <span class="cat-chip" style="background:${o.color};">${x(o.icon,{size:14})}</span>
                <span>
                  <span style="display:block;line-height:1.2;">${o.name}</span>
                  <span style="font-size:0.7rem;font-weight:600;color:var(--text-muted);">${o.subLabel}</span>
                </span>
              </span>
              <span style="font-variant-numeric:tabular-nums;font-size:0.8rem;color:${f?"var(--danger)":"inherit"};">
                <strong>${C(o.spent)}</strong>${o.planned>0?` / ${C(o.planned)}`:""}
              </span>
            </div>
            <div class="progress-bar">
              <div class="progress-bar__fill" style="width:${c}%;background:${f?"var(--danger)":o.color};"></div>
            </div>
          </div>
        `}).join(""):'<div style="font-size:0.84rem;color:var(--text-secondary);">Aún no tienes gastos fijos planeados. Agrégalos desde <strong>Ajustes → Salario y gastos planeados</strong>.</div>';return`
    <div class="card">
      <div class="budget-ring-wrap">
        <svg class="budget-ring-svg" viewBox="0 0 204 204">
          <circle cx="102" cy="102" r="${k}" fill="none" stroke="var(--ring-track)" stroke-width="18" />
          ${P}
        </svg>
        ${E}
        <div class="budget-ring-center">
          <span class="budget-ring-pct">${A}%</span>
          <span class="budget-ring-label">saldo disponible</span>
          <span class="budget-ring-sub" style="color:${_<0?"var(--danger)":"var(--cat-income)"};">${C(_)}</span>
        </div>
      </div>

      <div class="kpi-pair">
        <div class="kpi-box">
          <div class="kpi-box__label">Ingresos recibidos</div>
          <div class="kpi-box__value" style="color:var(--cat-income);">${C(d)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Gastos totales</div>
          <div class="kpi-box__value" style="color:var(--danger);">${C(u)}</div>
        </div>
      </div>

      <div class="kpi-pair" style="margin-bottom:0;">
        <div class="kpi-box">
          <div class="kpi-box__label">Ahorro realizado</div>
          <div class="kpi-box__value" style="color:var(--accent-text);">${C(v)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Saldo disponible</div>
          <div class="kpi-box__value" style="color:${_<0?"var(--danger)":"var(--cat-income)"};">${C(_)}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="section-header" style="margin-top:0;">
        <h2 class="section-title">Planeado vs Gastado</h2>
        <span class="section-meta">${na(z.year,z.month)}</span>
      </div>
      ${M}
    </div>
  `}function he(e,{mode:a,type:t,initialDate:n,existingTx:s=null,pendingItem:i=null,availablePending:d=[],categories:m,accounts:u,onSaved:v,setCloseHook:_}){var V,K,Y,de,se,ie,Q;e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const p=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",_==null||_(null)};_==null||_(p);const b=t==="expense",$=m.filter(j=>j.type===t&&!j.id.startsWith("j3d_")&&j.id!=="cdt_yield"),y=u.filter(j=>(b||j.type!=="credit_card")&&j.type!=="cdt");let l=!!(s!=null&&s.is_business),h=s?Math.abs(s.amount):i?Math.abs(i.amount):0,w=l?"__julifor3d__":(s==null?void 0:s.category_id)||((V=i==null?void 0:i.plannedItem)==null?void 0:V.category_id)||((K=$[0])==null?void 0:K.id)||(b?"other_expense":"other_income"),q=(s==null?void 0:s.account_id)||((Y=i==null?void 0:i.plannedItem)!=null&&Y.account_id&&y.some(j=>j.id===i.plannedItem.account_id)?i.plannedItem.account_id:((de=y[0])==null?void 0:de.id)||"");const g=a==="edit"?(s==null?void 0:s.date)||W():a==="settle"?W():n||W(),A=(s==null?void 0:s.note)||(i==null?void 0:i.title)||"",k=a==="settle"?(i==null?void 0:i.isoDate)||null:(s==null?void 0:s.scheduled_date)||null,r=a==="add"?d.filter(j=>j.type===t):[],N=a==="edit"?b?"Editar gasto":"Editar ingreso":a==="settle"?b?"Marcar como pagado":"Marcar como recibido":b?"Nuevo gasto":"Nuevo ingreso",T=[...$.map(j=>`<option value="${j.id}" ${j.id===w?"selected":""}>${j.name}</option>`)].join(""),P=y.map(j=>{const Z=j.type==="credit_card"?" (Tarjeta · aumenta deuda)":` (${C(j.balance)})`;return`<option value="${j.id}" ${j.id===q?"selected":""}>${j.name}${Z}</option>`}).join(""),L=y.find(j=>j.id===q),E=k?`
      <div class="card card--subtle" style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:12px;">
        <strong>Programado para:</strong> ${ne(k)}<br />
        Elige abajo el <strong>día real</strong> en que ${b?"pagaste":"recibiste"} (hoy por defecto). Se mostrarán ambas fechas y no se duplicará.
      </div>
    `:"",M=r.length>0?`
      <div class="field">
        <label>¿Corresponde a un pago programado? (evita duplicados)</label>
        <select id="tx-link-planned" class="input">
          <option value="">No, es un movimiento independiente</option>
          ${r.map(j=>`<option value="${j.id}">${j.title} · programado ${j.day?_t(j.isoDate):"sin fecha"} (${C(Math.abs(j.amount))})</option>`).join("")}
        </select>
      </div>
    `:"";e.innerHTML=`
    <div class="sheet-backdrop" data-tx-backdrop>
      <div class="sheet">
        <div class="sheet-header">
          <h2 class="sheet-title">${N}</h2>
          <button class="icon-btn" data-tx-close aria-label="Cerrar">${x("x",{size:18})}</button>
        </div>

        ${E}
        ${M}

        

        <div class="field">
          <label>Valor (COP$)</label>
          <input id="tx-amount" class="input" type="text" inputmode="numeric" placeholder="0" value="${h>0?H(h):""}" />
        </div>

        <div class="field">
          <label>Categoría</label>
          <select id="tx-category" class="input">${T}</select>
        </div>

        <div class="field">
          <label>${b?"Cuenta con la que pagas":"Cuenta donde entra el dinero"}</label>
          <select id="tx-account" class="input">${P}</select>
          <span id="tx-tc-hint" class="field-hint" style="display:${(L==null?void 0:L.type)==="credit_card"?"block":"none"};color:var(--danger);font-weight:700;">
            Compra con tarjeta de crédito: se registra como gasto del mes y aumenta tu deuda.
          </span>
        </div>

        <div class="field">
          <label>${a==="settle"?b?"Fecha real del pago":"Fecha real en que te pagaron":"Fecha"}</label>
          <input id="tx-date" class="input" type="date" value="${g}" />
        </div>

        <div class="field">
          <label>Descripción (opcional)</label>
          <input id="tx-note" class="input" type="text" placeholder="Ej: Almuerzo, gasolina, nómina..." value="${A.replace(/"/g,"&quot;")}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          ${a==="edit"?`<button type="button" class="btn btn--danger-outline" id="tx-delete-btn">${x("trash",{size:16})} Borrar</button>`:'<button type="button" class="btn btn--soft" data-tx-close>Cancelar</button>'}
          <button type="button" class="btn ${b?"btn--primary":"btn--income"}" id="tx-save-btn">
            ${x("check",{size:17})} ${a==="settle"?"Confirmar":"Guardar"}
          </button>
        </div>
      </div>
    </div>
  `,e.querySelectorAll("[data-tx-close]").forEach(j=>j.addEventListener("click",p)),(se=e.querySelector("[data-tx-backdrop]"))==null||se.addEventListener("click",j=>{j.target===j.currentTarget&&p()});const o=e.querySelector("#tx-amount"),c=e.querySelector("#tx-category"),f=e.querySelector("#tx-note"),S=e.querySelector("#tx-link-planned"),F=e.querySelector("#tx-is-j3d");o==null||o.addEventListener("input",()=>{h=G(o.value),o.value=h>0?H(h):""}),F==null||F.addEventListener("change",()=>{var j;l=!!F.checked,l?(c&&(c.value="__julifor3d__"),S&&(S.value="")):c&&c.value==="__julifor3d__"&&(c.value=((j=$[0])==null?void 0:j.id)||(b?"other_expense":"other_income"))}),c==null||c.addEventListener("change",()=>{const j=c.value==="__julifor3d__";l=j,F&&(F.checked=j),j&&S&&(S.value="")}),S==null||S.addEventListener("change",()=>{var Z;const j=r.find(oe=>oe.id===S.value);j&&(l=!1,F&&(F.checked=!1),o&&!G(o.value)&&(h=Math.abs(j.amount),o.value=H(h)),c&&((Z=j.plannedItem)!=null&&Z.category_id)&&(c.value=j.plannedItem.category_id),f&&!f.value.trim()&&(f.value=j.title))});const I=e.querySelector("#tx-account"),B=e.querySelector("#tx-tc-hint");I==null||I.addEventListener("change",()=>{q=I.value;const j=y.find(Z=>Z.id===q);B&&(B.style.display=(j==null?void 0:j.type)==="credit_card"?"block":"none")}),(ie=e.querySelector("#tx-delete-btn"))==null||ie.addEventListener("click",async()=>{s&&(await Mt(s.id),p(),U("Movimiento eliminado y saldo actualizado"),await v())}),(Q=e.querySelector("#tx-save-btn"))==null||Q.addEventListener("click",async()=>{var Ct,Ft;const j=G(o==null?void 0:o.value);if(j<=0){U("Ingresa un valor mayor a COP$0"),o==null||o.focus();return}const oe=(c==null?void 0:c.value)||w,ee=(I==null?void 0:I.value)||q,be=((Ct=e.querySelector("#tx-date"))==null?void 0:Ct.value)||W(),Ae=((f==null?void 0:f.value)||"").trim();if(!ee){U("No hay cuentas disponibles para registrar este movimiento");return}if(a==="edit"&&s){await da(s.id,{type:t,amount:j,category_id:oe,account_id:ee,date:be,note:Ae,is_business:0}),p(),U("Movimiento actualizado"),await v();return}const re=a==="settle"?i:S!=null&&S.value&&r.find(wa=>wa.id===S.value)||null,$a=await Se({type:t,amount:j,category_id:oe,account_id:ee,planned_item_id:((Ft=re==null?void 0:re.plannedItem)==null?void 0:Ft.id)||null,planned_period:(re==null?void 0:re.plannedPeriod)||null,scheduled_date:(re==null?void 0:re.isoDate)||null,date:be,note:Ae||(re==null?void 0:re.title)||"",is_business:0});p(),$a.duplicate?U("Este pago ya estaba marcado en este período"):U(re?b?"Pagado y vinculado sin duplicar":"Ingreso recibido y vinculado sin duplicar":b?"Gasto registrado":"Ingreso registrado"),await v()})}async function $t(e,{openSettings:a,openMoto:t,overlayRoot:n,setCloseOverlay:s}){var w,q,g,A,k;const[i,d,m,u,v]=await Promise.all([At(),Ya(z.year,z.month),Ja(z.year,z.month),ra(),ze()]),_=ws(z.year,z.month,i,d,m,u,v),p=new Map([..._.allCalendarItems.map(r=>[r.id,r]),..._.undatedPlanned.map(r=>[r.id,r])]),b=()=>$t(e,{openSettings:a,openMoto:t,overlayRoot:n,setCloseOverlay:s}),$=r=>{var E,M;const N=me(z.year,z.month,r),T=_.allCalendarItems.filter(o=>o.day===r);n.classList.add("is-open"),n.setAttribute("aria-hidden","false");const P=()=>{n.classList.remove("is-open"),n.setAttribute("aria-hidden","true"),n.innerHTML="",s==null||s(null)};s==null||s(P);const L=T.length>0?`<div class="tx-list" style="margin-bottom:14px;">${T.map(o=>fa(o,z.month)).join("")}</div>`:'<p style="font-size:0.86rem;color:var(--text-secondary);margin:0 0 14px;">No hay pagos ni movimientos registrados en esta fecha.</p>';n.innerHTML=`
      <div class="sheet-backdrop" data-day-backdrop>
        <div class="sheet">
          <div class="sheet-header">
            <h2 class="sheet-title">${r} de ${na(z.year,z.month).toLowerCase()}</h2>
            <button class="icon-btn" data-day-close aria-label="Cerrar">${x("x",{size:18})}</button>
          </div>
          ${L}
          <div class="quick-actions" style="margin-bottom:0;">
            <button class="btn btn--expense" data-day-add="expense">${x("minus",{size:16})} + Gasto</button>
            <button class="btn btn--income" data-day-add="income">${x("plus",{size:16})} + Ingreso</button>
          </div>
        </div>
      </div>
    `,(E=n.querySelector("[data-day-close]"))==null||E.addEventListener("click",P),(M=n.querySelector("[data-day-backdrop]"))==null||M.addEventListener("click",o=>{o.target===o.currentTarget&&P()}),n.querySelectorAll("[data-day-add]").forEach(o=>{o.addEventListener("click",()=>{const c=o.dataset.dayAdd;he(n,{mode:"add",type:c,initialDate:N,availablePending:_.allPendingSettleable,categories:u,accounts:v,onSaved:b,setCloseHook:s})})}),n.querySelectorAll("[data-settle-id]").forEach(o=>{o.addEventListener("click",c=>{c.stopPropagation();const f=p.get(o.dataset.settleId);f&&he(n,{mode:"settle",type:f.type,pendingItem:f,categories:u,accounts:v,onSaved:b,setCloseHook:s})})}),n.querySelectorAll("[data-edit-tx]").forEach(o=>{o.addEventListener("click",()=>{const c=p.get(o.dataset.editTx);c!=null&&c.txRecord&&he(n,{mode:"edit",type:c.txRecord.type,existingTx:c.txRecord,categories:u,accounts:v,onSaved:b,setCloseHook:s})})}),n.querySelectorAll("[data-cdt-quick-contrib]").forEach(o=>{o.addEventListener("click",c=>{c.stopPropagation();const f=_.accMap.get(o.dataset.cdtQuickContrib);f&&We(n,{cdtAccount:f,accounts:v,onSaved:b,setCloseOverlay:s})})}),n.querySelectorAll("[data-cdt-quick-yield]").forEach(o=>{o.addEventListener("click",c=>{c.stopPropagation();const f=_.accMap.get(o.dataset.cdtQuickYield);f&&Ye(n,{cdtAccount:f,onSaved:b,setCloseOverlay:s})})}),n.querySelectorAll("[data-open-moto-shortcut]").forEach(o=>{o.addEventListener("click",c=>{c.stopPropagation(),P(),t==null||t()})})},y=z.subTab==="calendario"?xs(_):z.subTab==="proximos"?ks(_):z.subTab==="presupuesto"?Ls(i,d,u,v):Ts(_),l=_.upcomingItems.length;e.innerHTML=`<section class="screen">${$s(l)}${y}</section>`,(w=e.querySelector('[data-action="open-settings"]'))==null||w.addEventListener("click",a),(q=e.querySelector('[data-action="month-prev"]'))==null||q.addEventListener("click",()=>{const r=je(z.year,z.month,-1);z.year=r.year,z.month=r.month,b()}),(g=e.querySelector('[data-action="month-next"]'))==null||g.addEventListener("click",()=>{const r=je(z.year,z.month,1);z.year=r.year,z.month=r.month,b()}),e.querySelectorAll("[data-subtab]").forEach(r=>{r.addEventListener("click",()=>{z.subTab=r.dataset.subtab,b()})});const h=()=>{const r=new Date;return r.getFullYear()===z.year&&r.getMonth()===z.month?W():me(z.year,z.month,1)};(A=e.querySelector('[data-action="add-expense"]'))==null||A.addEventListener("click",()=>{he(n,{mode:"add",type:"expense",initialDate:h(),availablePending:_.allPendingSettleable,categories:u,accounts:v,onSaved:b,setCloseHook:s})}),(k=e.querySelector('[data-action="add-income"]'))==null||k.addEventListener("click",()=>{he(n,{mode:"add",type:"income",initialDate:h(),availablePending:_.allPendingSettleable,categories:u,accounts:v,onSaved:b,setCloseHook:s})}),e.querySelectorAll("[data-settle-id]").forEach(r=>{r.addEventListener("click",N=>{N.stopPropagation();const T=p.get(r.dataset.settleId);T&&he(n,{mode:"settle",type:T.type,pendingItem:T,categories:u,accounts:v,onSaved:b,setCloseHook:s})})}),e.querySelectorAll("[data-edit-tx]").forEach(r=>{r.addEventListener("click",()=>{const N=p.get(r.dataset.editTx);N!=null&&N.txRecord&&he(n,{mode:"edit",type:N.txRecord.type,existingTx:N.txRecord,categories:u,accounts:v,onSaved:b,setCloseHook:s})})}),e.querySelectorAll("[data-cdt-quick-contrib]").forEach(r=>{r.addEventListener("click",N=>{N.stopPropagation();const T=_.accMap.get(r.dataset.cdtQuickContrib);T&&We(n,{cdtAccount:T,accounts:v,onSaved:b,setCloseOverlay:s})})}),e.querySelectorAll("[data-cdt-quick-yield]").forEach(r=>{r.addEventListener("click",N=>{N.stopPropagation();const T=_.accMap.get(r.dataset.cdtQuickYield);T&&Ye(n,{cdtAccount:T,onSaved:b,setCloseOverlay:s})})}),e.querySelectorAll("[data-open-moto-shortcut]").forEach(r=>{r.addEventListener("click",N=>{N.stopPropagation(),t==null||t()})}),e.querySelectorAll("[data-cal-day]").forEach(r=>{r.addEventListener("click",()=>{$(Number(r.dataset.calDay))})})}const bt={estudio:"./assets/goals/estudio.jpg",empresa:"./assets/goals/empresa.jpg",emergencias:"./assets/goals/emergencias.jpg",apartamento:"./assets/goals/apartamento.jpg",ahorro:"./assets/goals/ahorro.jpg",moto:"./assets/goals/moto.jpg",tech3d:"./assets/goals/tech3d.jpg",viaje:"./assets/goals/viaje.jpg"},De={estudio:"estudio",empresa:"empresa",negocio:"empresa",emergencias:"emergencias",apartamento:"apartamento",general:"ahorro"};function Ss(e,a){const t=e.account_id?a.get(e.account_id):null,n=t?Math.max(0,Number(t.balance)||0):Math.max(0,Number(e.saved_amount)||0),s=Math.max(0,Number(e.target_amount)||0),i=Math.max(0,s-n),d=s>0?Math.min(100,Math.round(n/s*100)):0,m=e.goal_type==="estudio"||Number(e.recurring_months)>0,u=Number(e.recurring_months)||6,v=Ua(e.target_date),_=Math.ceil(m?s/u:i/Math.max(1,v));return{linkedAcc:t,saved:n,target:s,remaining:i,pct:d,isStudy:m,monthsLeft:v,monthlySuggested:_}}function Jt(e,{goal:a=null,accounts:t,onSaved:n,setCloseOverlay:s}){var q,g,A;e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const i=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",s==null||s(null)};s==null||s(i);const d=t.filter(k=>k.type==="cdt"),m=!!(a!=null&&a.id),u=(a==null?void 0:a.goal_type)==="negocio"?"general":(a==null?void 0:a.goal_type)||"general",v=(a==null?void 0:a.target_date)||we(u==="estudio"?6:12).iso,_=(a==null?void 0:a.image_key)||De[u]||"ahorro",p=_==="tech3d"||_==="empresa"?"ahorro":_;e.innerHTML=`
    <div class="sheet-backdrop" data-ge-close>
      <div class="sheet" data-ge-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">${m?"Editar meta":"Nueva meta"}</h2>
          <button class="icon-btn" data-ge-close aria-label="Cerrar">${x("x",{size:18})}</button>
        </div>

        <div class="field">
          <label>Tipo de meta</label>
          <select id="ge-type" class="input">
            
            <option value="estudio" ${u==="estudio"?"selected":""}>Estudio (se repite cada 6 meses)</option>
            <option value="apartamento" ${u==="apartamento"?"selected":""}>Apartamento</option>
            <option value="emergencias" ${u==="emergencias"?"selected":""}>Emergencias</option>
            <option value="general" ${u==="general"?"selected":""}>Ahorro / Otra meta</option>
          </select>
        </div>

        <div class="field">
          <label>Nombre</label>
          <input id="ge-name" class="input" type="text" placeholder="Ej: Semestre, Apartamento, Emergencias, Viaje..." value="${((a==null?void 0:a.name)||"").replace(/"/g,"&quot;")}" />
        </div>

        <div class="field">
          <label>Cuenta CDT vinculada</label>
          <select id="ge-acc" class="input">
            <option value="" ${a!=null&&a.account_id?"":"selected"}>${d.length>0?"Sin vincular a CDT":"Sin CDT creado aún (créalo en Cuentas)"}</option>
            ${d.map(k=>`<option value="${k.id}" ${(a==null?void 0:a.account_id)===k.id?"selected":""}>${k.name} (${C(k.balance)})</option>`).join("")}
          </select>
        </div>

        <div class="field" id="ge-saved-wrap" style="display:${a!=null&&a.account_id?"none":"block"};">
          <label>Ahorrado actual (COP$)</label>
          <input id="ge-saved" class="input" type="text" inputmode="numeric" placeholder="0" value="${a!=null&&a.saved_amount?H(a.saved_amount):""}" />
        </div>

        <div class="field">
          <label>Valor objetivo (COP$)</label>
          <input id="ge-target" class="input" type="text" inputmode="numeric" placeholder="0" value="${a!=null&&a.target_amount?H(a.target_amount):""}" />
        </div>

        <div class="field">
          <label>Fecha objetivo</label>
          <input id="ge-date" class="input" type="date" value="${v}" />
        </div>

        <div class="field">
          <label>Imagen de fondo</label>
          <select id="ge-img" class="input">
            <option value="estudio" ${p==="estudio"?"selected":""}>Estudio</option>
            
            <option value="emergencias" ${p==="emergencias"?"selected":""}>Emergencias</option>
            <option value="apartamento" ${p==="apartamento"?"selected":""}>Apartamento</option>
            
            <option value="ahorro" ${p==="ahorro"?"selected":""}>Ahorro / Montañas</option>
            <option value="moto" ${p==="moto"?"selected":""}>Moto</option>
            <option value="viaje" ${p==="viaje"?"selected":""}>Viaje</option>
          </select>
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          ${m?`<button class="btn btn--danger-outline" id="ge-del">${x("trash",{size:16})} Borrar</button>`:'<button class="btn btn--soft" data-ge-close>Cancelar</button>'}
          <button class="btn btn--primary" id="ge-save">${x("check",{size:17})} Guardar</button>
        </div>
      </div>
    </div>
  `,e.querySelectorAll("[data-ge-close]").forEach(k=>k.addEventListener("click",i)),(q=e.querySelector("[data-ge-stop]"))==null||q.addEventListener("click",k=>k.stopPropagation());const b=e.querySelector("#ge-target"),$=e.querySelector("#ge-saved"),y=e.querySelector("#ge-saved-wrap"),l=e.querySelector("#ge-type"),h=e.querySelector("#ge-acc"),w=e.querySelector("#ge-img");[b,$].forEach(k=>{k==null||k.addEventListener("input",()=>{const r=G(k.value);k.value=r>0?H(r):""})}),h==null||h.addEventListener("change",()=>{y&&(y.style.display=h.value?"none":"block")}),l==null||l.addEventListener("change",()=>{!m&&w&&De[l.value]&&(w.value=De[l.value])}),(g=e.querySelector("#ge-del"))==null||g.addEventListener("click",async()=>{a!=null&&a.id&&(await Qa(a.id),i(),U("Meta eliminada"),await(n==null?void 0:n()))}),(A=e.querySelector("#ge-save"))==null||A.addEventListener("click",async()=>{var M,o;const k=(((M=e.querySelector("#ge-name"))==null?void 0:M.value)||"").trim(),r=G(b==null?void 0:b.value),N=G($==null?void 0:$.value),T=(l==null?void 0:l.value)||"general",P=(h==null?void 0:h.value)||null,L=((o=e.querySelector("#ge-date"))==null?void 0:o.value)||v,E=(w==null?void 0:w.value)||De[T]||"ahorro";if(!k||r<=0){U("Ingresa un nombre y un valor objetivo mayor a COP$0");return}await Nt({...a||{},name:k,target_amount:r,saved_amount:P?0:N,target_date:L,image_key:E,account_id:P,goal_type:T,recurring_months:T==="estudio"?6:0,cycle_number:(a==null?void 0:a.cycle_number)||1}),i(),U("Meta guardada"),await(n==null?void 0:n())})}function As(e,{goal:a,savedInCdt:t,onSaved:n,setCloseOverlay:s}){var m,u;e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const i=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",s==null||s(null)};s==null||s(i);const d=W();e.innerHTML=`
    <div class="sheet-backdrop" data-sc-close>
      <div class="sheet" data-sc-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Registrar pago del semestre</h2>
          <button class="icon-btn" data-sc-close aria-label="Cerrar">${x("x",{size:18})}</button>
        </div>

        <div class="field">
          <label>Valor pagado este semestre (COP$)</label>
          <input id="sc-paid" class="input" type="text" inputmode="numeric" value="${H(a.target_amount)}" />
        </div>

        <div class="field">
          <label>Valor objetivo del siguiente semestre</label>
          <input id="sc-next" class="input" type="text" inputmode="numeric" value="${H(a.target_amount)}" />
        </div>

        <div class="field">
          <label>Fecha del pago</label>
          <input id="sc-date" class="input" type="date" value="${d}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-sc-close>Cancelar</button>
          <button class="btn btn--primary" id="sc-save">${x("check",{size:17})} Cerrar ciclo e iniciar siguiente</button>
        </div>
      </div>
    </div>
  `,e.querySelectorAll("[data-sc-close]").forEach(v=>v.addEventListener("click",i)),(m=e.querySelector("[data-sc-stop]"))==null||m.addEventListener("click",v=>v.stopPropagation()),["#sc-paid","#sc-next"].forEach(v=>{const _=e.querySelector(v);_==null||_.addEventListener("input",()=>{const p=G(_.value);_.value=p>0?H(p):""})}),(u=e.querySelector("#sc-save"))==null||u.addEventListener("click",async()=>{var b,$,y;const v=G((b=e.querySelector("#sc-paid"))==null?void 0:b.value),_=G(($=e.querySelector("#sc-next"))==null?void 0:$.value),p=((y=e.querySelector("#sc-date"))==null?void 0:y.value)||d;if(_<=0){U("Ingresa el valor para el siguiente semestre");return}await tn({goal:a,paidAmount:a.account_id?v:0,nextTargetAmount:_,date:p,note:`Pago ${a.name}`}),i(),U("Semestre cerrado · Nuevo ciclo de 6 meses iniciado"),await(n==null?void 0:n())})}async function ha(e,{openSettings:a,overlayRoot:t,setCloseOverlay:n}){var b,$;const[s,i]=await Promise.all([Ka(),ze()]),d=new Map(i.map(y=>[y.id,y])),m=()=>ha(e,{openSettings:a,overlayRoot:t,setCloseOverlay:n}),u=s.map(y=>({goal:y,metrics:Ss(y,d)})),v=new Set,_=u.reduce((y,{goal:l,metrics:h})=>h.linkedAcc?v.has(h.linkedAcc.id)?y:(v.add(h.linkedAcc.id),y+h.saved):y+h.saved,0),p=u.length>0?u.map(({goal:y,metrics:l})=>{const h=bt[y.image_key]||bt[De[y.goal_type]]||bt.ahorro,w=l.linkedAcc?`${l.linkedAcc.name}${l.isStudy?` · Ciclo ${y.cycle_number||1} (6m)`:""}`:l.isStudy?`Cada 6 meses · Ciclo ${y.cycle_number||1}`:y.goal_type==="apartamento"?"Apartamento":y.goal_type==="emergencias"?"Emergencias":y.goal_type==="empresa"||y.goal_type==="negocio"?"Empresa":"Meta personal";return`
              <div style="margin-bottom:6px;">
                <article class="goal-card">
                  <img class="goal-card__bg" src="${h}" alt="${y.name}" loading="lazy" />
                  <div class="goal-card__scrim"></div>

                  <div class="goal-card__top">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                      <span class="bank-card__tag" style="background:rgba(10,16,28,0.62);font-size:0.72rem;">${w}</span>
                      <button type="button" class="bank-card__tag" style="background:rgba(10,16,28,0.62);font-size:0.72rem;color:#fff;" data-goal-edit="${y.id}">Editar</button>
                    </div>
                    <div class="goal-card__name">${y.name}</div>
                    <div class="goal-card__target">${C(l.target)}</div>
                    <div class="goal-card__date">
                      ${y.target_date?`Para llegar antes del ${ne(y.target_date)}`:"Sin fecha límite"}
                    </div>
                  </div>

                  <div class="goal-card__bottom">
                    <div class="goal-card__pct">${l.pct}%</div>
                    <div class="goal-progress">
                      <div class="goal-progress__fill" style="width:${l.pct}%;"></div>
                    </div>
                    <div class="goal-stats">
                      <div class="goal-stat">
                        <div class="goal-stat__label">${l.linkedAcc?`AHORRADO (${l.linkedAcc.name.toUpperCase()})`:"AHORRADO"}</div>
                        <div class="goal-stat__val">${C(l.saved)}</div>
                      </div>
                      <div class="goal-stat">
                        <div class="goal-stat__label">RESTANTE</div>
                        <div class="goal-stat__val">${C(l.remaining)}</div>
                      </div>
                    </div>
                    <div style="text-align:center;font-size:0.78rem;margin-top:10px;opacity:0.95;">
                      Aporte mensual sugerido: <strong>${C(l.monthlySuggested)}/mes</strong>
                      ${l.isStudy?" (valor ÷ 6)":` (${l.monthsLeft} ${l.monthsLeft===1?"mes":"meses"} rest.)`}
                    </div>
                  </div>
                </article>

                <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
                  ${l.linkedAcc?`
                    <button type="button" class="btn btn--primary btn--sm" style="flex:1;" data-goal-contrib="${l.linkedAcc.id}">
                      ${x("plus",{size:14})} Aporte al CDT
                    </button>
                    <button type="button" class="btn btn--income btn--sm" style="flex:1;" data-goal-yield="${l.linkedAcc.id}">
                      ${x("trending",{size:14})} Rendimientos
                    </button>
                  `:""}
                  ${l.isStudy?`<button type="button" class="btn btn--soft btn--sm" style="width:100%;" data-study-close="${y.id}">${x("check",{size:14})} Registrar pago del semestre y abrir siguiente ciclo</button>`:""}
                </div>
              </div>
            `}).join(""):`
        <div class="card card--subtle" style="text-align:center;padding:24px 16px;">
          <div style="font-size:1rem;font-weight:800;margin-bottom:6px;">Todavía no tienes metas</div>
          <div style="font-size:0.84rem;color:var(--text-secondary);">Pulsa <strong>Añadir una meta</strong> para crear metas de Estudio, Apartamento, Emergencias o Ahorro.</div>
        </div>
      `;e.innerHTML=`
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Metas</h1>
          <span class="top-bar__subtitle">Ahorro planeado</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${x("settings",{size:11,strokeWidth:2.5})}</span>
        </button>
      </div>

      <div class="hero-total" style="margin-bottom:14px;">
        <div class="hero-total__label">Total ahorrado</div>
        <div class="hero-total__amount" style="color:var(--cat-income);">${C(_)}</div>
      </div>

      <div class="goals-stack">${p}</div>

      <button class="btn btn--primary btn--block" data-action="add-goal">
        ${x("plus",{size:18})} Añadir una meta
      </button>
    </section>
  `,(b=e.querySelector('[data-action="open-settings"]'))==null||b.addEventListener("click",a),($=e.querySelector('[data-action="add-goal"]'))==null||$.addEventListener("click",()=>{Jt(t,{accounts:i,onSaved:m,setCloseOverlay:n})}),e.querySelectorAll("[data-goal-edit]").forEach(y=>{y.addEventListener("click",()=>{const l=s.find(h=>h.id===y.dataset.goalEdit);l&&Jt(t,{goal:l,accounts:i,onSaved:m,setCloseOverlay:n})})}),e.querySelectorAll("[data-goal-contrib]").forEach(y=>{y.addEventListener("click",()=>{const l=d.get(y.dataset.goalContrib);l&&We(t,{cdtAccount:l,accounts:i,onSaved:m,setCloseOverlay:n})})}),e.querySelectorAll("[data-goal-yield]").forEach(y=>{y.addEventListener("click",()=>{const l=d.get(y.dataset.goalYield);l&&Ye(t,{cdtAccount:l,onSaved:m,setCloseOverlay:n})})}),e.querySelectorAll("[data-study-close]").forEach(y=>{y.addEventListener("click",()=>{const l=u.find(h=>h.goal.id===y.dataset.studyClose);l&&As(t,{goal:l.goal,savedInCdt:l.metrics.saved,onSaved:m,setCloseOverlay:n})})})}const Kt=["#1864EB","#2E8B57","#7B4FD4","#DC6A26","#0D8088","#D9383A","#B87400","#475569"],te={filter:"all"};function Ns(e){if(!e)return"";const[a,t="09:00"]=String(e).split("T");return`${ne(a)} · ${t.slice(0,5)}`}function Ms(e){if(!e)return!1;const[a,t="09:00"]=String(e).split("T"),[n,s,i]=String(a).split("-").map(Number),[d,m]=String(t).split(":").map(Number);return!n||!s||!i?!1:new Date(n,s-1,i,Number.isFinite(d)?d:9,Number.isFinite(m)?m:0,0,0).getTime()<Date.now()}function le(e){return String(e||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function Qt(e,{group:a=null,onSaved:t,setCloseOverlay:n}){e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const s=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",n==null||n(null)};n==null||n(s);const i=!!(a!=null&&a.id);let d=(a==null?void 0:a.color)||Kt[0],m=(a==null?void 0:a.name)||"";const u=()=>{var _,p,b;const v=Kt.map($=>`
      <button
        type="button"
        class="color-swatch-btn ${$.toLowerCase()===d.toLowerCase()?"is-selected":""}"
        style="background:${$};color:#fff;"
        data-grp-color="${$}"
      >
        ${$.toLowerCase()===d.toLowerCase()?x("check",{size:15,strokeWidth:3}):""}
      </button>
    `).join("");e.innerHTML=`
      <div class="sheet-backdrop" data-ng-close>
        <div class="sheet" data-ng-stop>
          <div class="sheet-header">
            <h2 class="sheet-title">${i?"Editar grupo":"Nuevo grupo de notas"}</h2>
            <button class="icon-btn" data-ng-close aria-label="Cerrar">${x("x",{size:18})}</button>
          </div>

          <div class="field">
            <label>Nombre del grupo</label>
            <input id="ng-name" class="input" type="text" placeholder="Ej: Personal, Compras, Estudio, Pendientes..." value="${le(m)}" />
          </div>

          <div style="font-size:0.78rem;font-weight:800;color:var(--text-secondary);margin-bottom:6px;">Color del grupo</div>
          <div class="color-palette" style="grid-template-columns:repeat(8,1fr);margin-bottom:14px;">${v}</div>

          <div class="quick-actions" style="margin-bottom:0;margin-top:8px;">
            ${i?`<button type="button" class="btn btn--danger-outline" id="ng-del">${x("trash",{size:16})} Borrar</button>`:'<button type="button" class="btn btn--soft" data-ng-close>Cancelar</button>'}
            <button type="button" class="btn btn--primary" id="ng-save">${x("check",{size:17})} Guardar</button>
          </div>
        </div>
      </div>
    `,e.querySelectorAll("[data-ng-close]").forEach($=>$.addEventListener("click",s)),(_=e.querySelector("[data-ng-stop]"))==null||_.addEventListener("click",$=>$.stopPropagation()),e.querySelectorAll("[data-grp-color]").forEach($=>{$.addEventListener("click",()=>{var y;m=((y=e.querySelector("#ng-name"))==null?void 0:y.value)||"",d=$.dataset.grpColor,u()})}),(p=e.querySelector("#ng-del"))==null||p.addEventListener("click",async()=>{a!=null&&a.id&&(await cn(a.id),te.filter===a.id&&(te.filter="all"),s(),U("Grupo eliminado (sus notas quedaron sin grupo)"),await(t==null?void 0:t()))}),(b=e.querySelector("#ng-save"))==null||b.addEventListener("click",async()=>{var y;const $=(((y=e.querySelector("#ng-name"))==null?void 0:y.value)||"").trim();if(!$){U("Escribe un nombre para el grupo");return}await rn({id:a==null?void 0:a.id,name:$,color:d}),s(),U("Grupo guardado"),await(t==null?void 0:t())})};u()}function Zt(e,{note:a=null,groups:t=[],defaultGroupId:n=null,onSaved:s,setCloseOverlay:i}){e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const d=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",i==null||i(null)};i==null||i(d);const m=!!(a!=null&&a.id),u=a!=null&&a.reminder_enabled&&(a!=null&&a.reminder_at)?String(a.reminder_at):"",[v,_]=u?u.split("T"):[W(),"09:00"];let p=!!(a!=null&&a.reminder_enabled&&(a!=null&&a.reminder_at)),b=(a==null?void 0:a.title)||"",$=(a==null?void 0:a.content)||"",y=(a==null?void 0:a.group_id)??n??"",l=!!(a!=null&&a.pinned),h=v||W(),w=(_||"09:00").slice(0,5);const q=()=>{var A,k,r,N;e.innerHTML=`
      <div class="sheet-backdrop" data-nt-close>
        <div class="sheet" data-nt-stop>
          <div class="sheet-header">
            <h2 class="sheet-title">${m?"Editar nota":"Nueva nota"}</h2>
            <button class="icon-btn" data-nt-close aria-label="Cerrar">${x("x",{size:18})}</button>
          </div>

          <div class="field">
            <label>Título</label>
            <input id="nt-title" class="input" type="text" placeholder="Ej: Comprar filamento, Pagar internet..." value="${le(b)}" />
          </div>

          <div class="field">
            <label>Contenido</label>
            <textarea id="nt-content" class="input" rows="4" placeholder="Escribe los detalles de tu nota..." style="resize:vertical;min-height:92px;">${le($)}</textarea>
          </div>

          <div class="field">
            <label>Grupo</label>
            <select id="nt-group" class="input">
              <option value="" ${y?"":"selected"}>Sin grupo</option>
              ${t.map(T=>`<option value="${T.id}" ${y===T.id?"selected":""}>${le(T.name)}</option>`).join("")}
            </select>
          </div>

          <label class="tx-j3d-toggle" style="margin-bottom:10px;">
            <input id="nt-pinned" type="checkbox" ${l?"checked":""} />
            <span>
              <strong>Fijar nota arriba</strong>
              <span class="tx-j3d-toggle__sub">Mantener esta nota al inicio de la lista</span>
            </span>
          </label>

          <label class="tx-j3d-toggle" style="margin-bottom:${p?"10px":"12px"};">
            <input id="nt-rem-enabled" type="checkbox" ${p?"checked":""} />
            <span>
              <strong>Activar recordatorio</strong>
              <span class="tx-j3d-toggle__sub">Recibe una notificación local en la fecha y hora elegida</span>
            </span>
          </label>

          ${p?`
            <div class="field-grid">
              <div class="field">
                <label>Fecha del recordatorio</label>
                <input id="nt-rem-date" class="input" type="date" value="${h}" />
              </div>
              <div class="field">
                <label>Hora</label>
                <input id="nt-rem-time" class="input" type="time" value="${w}" />
              </div>
            </div>
          `:""}

          <div class="quick-actions" style="margin-bottom:0;margin-top:10px;">
            ${m?`<button type="button" class="btn btn--danger-outline" id="nt-del">${x("trash",{size:16})} Borrar</button>`:'<button type="button" class="btn btn--soft" data-nt-close>Cancelar</button>'}
            <button type="button" class="btn btn--primary" id="nt-save">${x("check",{size:17})} Guardar</button>
          </div>
        </div>
      </div>
    `,e.querySelectorAll("[data-nt-close]").forEach(T=>T.addEventListener("click",d)),(A=e.querySelector("[data-nt-stop]"))==null||A.addEventListener("click",T=>T.stopPropagation());const g=()=>{var T,P,L,E;b=((T=e.querySelector("#nt-title"))==null?void 0:T.value)||"",$=((P=e.querySelector("#nt-content"))==null?void 0:P.value)||"",y=((L=e.querySelector("#nt-group"))==null?void 0:L.value)||"",l=!!((E=e.querySelector("#nt-pinned"))!=null&&E.checked),e.querySelector("#nt-rem-date")&&(h=e.querySelector("#nt-rem-date").value||W()),e.querySelector("#nt-rem-time")&&(w=e.querySelector("#nt-rem-time").value||"09:00")};(k=e.querySelector("#nt-rem-enabled"))==null||k.addEventListener("change",T=>{g(),p=!!T.target.checked,q()}),(r=e.querySelector("#nt-del"))==null||r.addEventListener("click",async()=>{a!=null&&a.id&&(await ln(a.id),d(),U("Nota eliminada"),await(s==null?void 0:s()))}),(N=e.querySelector("#nt-save"))==null||N.addEventListener("click",async()=>{if(g(),!b.trim()&&!$.trim()){U("Escribe un título o contenido para la nota");return}const T=p&&h?`${h}T${w||"09:00"}`:null;await dn({id:a==null?void 0:a.id,title:b.trim()||$.trim().slice(0,40),content:$.trim(),group_id:y||null,reminder_enabled:p&&!!T,reminder_at:T,pinned:l}),d(),U(p?"Nota guardada con recordatorio":"Nota guardada"),await(s==null?void 0:s())})};q()}async function wt(e,{openSettings:a,overlayRoot:t,setCloseOverlay:n,resyncNotifications:s}){var $,y,l;const[i,d]=await Promise.all([on(),la()]),m=new Map(i.map(h=>[h.id,h])),u=async()=>{await(s==null?void 0:s()),await wt(e,{openSettings:a,overlayRoot:t,setCloseOverlay:n,resyncNotifications:s})};te.filter!=="all"&&te.filter!=="reminders"&&!m.has(te.filter)&&(te.filter="all");const v=d.filter(h=>h.reminder_enabled&&h.reminder_at).length,_=[`<button type="button" class="group-pill ${te.filter==="all"?"is-active":""}" data-note-filter="all">
      Todas <span>${d.length}</span>
    </button>`,`<button type="button" class="group-pill ${te.filter==="reminders"?"is-active":""}" data-note-filter="reminders">
      ${x("bell",{size:13})} Recordatorios <span>${v}</span>
    </button>`,...i.map(h=>{const w=d.filter(q=>q.group_id===h.id).length;return`
        <button type="button" class="group-pill ${te.filter===h.id?"is-active":""}" data-note-filter="${h.id}">
          <span class="group-pill__dot" style="background:${h.color};"></span>
          ${le(h.name)} <span>${w}</span>
        </button>
      `})].join(""),p=h=>{const w=h.group_id?m.get(h.group_id):null,q=!!(h.reminder_enabled&&h.reminder_at),g=q&&Ms(h.reminder_at);return`
      <article class="note-card" data-note-edit="${h.id}" style="border-left:4px solid ${w?w.color:"var(--accent)"};">
        <div class="note-card__top">
          <div class="note-card__title">
            ${h.pinned?`<span style="color:var(--accent-text);display:inline-flex;vertical-align:middle;margin-right:4px;">${x("pin",{size:14})}</span>`:""}
            ${le(h.title)}
          </div>
          ${w?`<span class="day-group__badge" style="color:${w.color};">${le(w.name)}</span>`:""}
        </div>
        ${h.content?`<div class="note-card__body">${le(h.content)}</div>`:""}
        ${q?`<div class="note-card__reminder ${g?"is-overdue":""}">
                ${x("bell",{size:13})}
                <span>${g?"Vencido · ":""}${Ns(h.reminder_at)}</span>
              </div>`:""}
      </article>
    `};let b="";if(te.filter==="all")if(d.length===0)b=`
        <div class="card card--subtle" style="text-align:center;padding:24px 16px;">
          <div style="font-size:1rem;font-weight:800;margin-bottom:6px;">Sin notas todavía</div>
          <div style="font-size:0.84rem;color:var(--text-secondary);">Crea notas, agrúpalas por tema y agrégales recordatorios con notificación.</div>
        </div>
      `;else{const h=[];for(const q of i){const g=d.filter(A=>A.group_id===q.id);g.length!==0&&h.push(`
          <div class="section-header">
            <h2 class="section-title" style="display:flex;align-items:center;gap:6px;">
              <span class="group-pill__dot" style="background:${q.color};"></span>
              ${le(q.name)}
            </h2>
            <button type="button" class="section-meta" data-group-edit="${q.id}" style="text-decoration:underline;">Editar grupo</button>
          </div>
          <div class="tx-list">${g.map(p).join("")}</div>
        `)}const w=d.filter(q=>!q.group_id||!m.has(q.group_id));w.length>0&&h.push(`
          <div class="section-header">
            <h2 class="section-title">${i.length>0?"Sin grupo":"Mis notas"}</h2>
            <span class="section-meta">${w.length}</span>
          </div>
          <div class="tx-list">${w.map(p).join("")}</div>
        `),b=h.join("")}else{const h=te.filter==="reminders"?d.filter(q=>q.reminder_enabled&&q.reminder_at):d.filter(q=>q.group_id===te.filter),w=m.get(te.filter);b=`
      ${w?`<div class="section-header">
              <h2 class="section-title" style="display:flex;align-items:center;gap:6px;">
                <span class="group-pill__dot" style="background:${w.color};"></span>
                ${le(w.name)}
              </h2>
              <button type="button" class="section-meta" data-group-edit="${w.id}" style="text-decoration:underline;">Editar grupo</button>
            </div>`:""}
      ${h.length>0?`<div class="tx-list">${h.map(p).join("")}</div>`:'<div class="card card--subtle" style="text-align:center;font-size:0.84rem;color:var(--text-secondary);">No hay notas en esta vista.</div>'}
    `}e.innerHTML=`
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Notas</h1>
          <span class="top-bar__subtitle">Agrupadas y con recordatorios</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${x("settings",{size:11,strokeWidth:2.5})}</span>
        </button>
      </div>

      <div class="quick-actions">
        <button type="button" class="btn btn--primary" data-note-add>
          ${x("plus",{size:17})} Nueva nota
        </button>
        <button type="button" class="btn btn--soft" data-group-add>
          ${x("folder",{size:17})} Nuevo grupo
        </button>
      </div>

      <div class="notes-groups-bar">${_}</div>

      ${b}
    </section>
  `,($=e.querySelector('[data-action="open-settings"]'))==null||$.addEventListener("click",a),(y=e.querySelector("[data-note-add]"))==null||y.addEventListener("click",()=>{const h=te.filter!=="all"&&te.filter!=="reminders"?te.filter:null;Zt(t,{note:null,groups:i,defaultGroupId:h,onSaved:u,setCloseOverlay:n})}),(l=e.querySelector("[data-group-add]"))==null||l.addEventListener("click",()=>{Qt(t,{group:null,onSaved:u,setCloseOverlay:n})}),e.querySelectorAll("[data-note-filter]").forEach(h=>{h.addEventListener("click",()=>{te.filter=h.dataset.noteFilter,wt(e,{openSettings:a,overlayRoot:t,setCloseOverlay:n,resyncNotifications:s})})}),e.querySelectorAll("[data-group-edit]").forEach(h=>{h.addEventListener("click",()=>{const w=m.get(h.dataset.groupEdit);w&&Qt(t,{group:w,onSaved:u,setCloseOverlay:n})})}),e.querySelectorAll("[data-note-edit]").forEach(h=>{h.addEventListener("click",()=>{const w=d.find(q=>q.id===h.dataset.noteEdit);w&&Zt(t,{note:w,groups:i,onSaved:u,setCloseOverlay:n})})})}function Ds(e){e.CapacitorUtils.Synapse=new Proxy({},{get(a,t){return new Proxy({},{get(n,s){return(i,d,m)=>{const u=e.Capacitor.Plugins[t];if(u===void 0){m(new Error(`Capacitor plugin ${t} not found`));return}if(typeof u[s]!="function"){m(new Error(`Method ${s} not found in Capacitor plugin ${t}`));return}(async()=>{try{const v=await u[s](i);d(v)}catch(v){m(v)}})()}}})}})}function qs(e){e.CapacitorUtils.Synapse=new Proxy({},{get(a,t){return e.cordova.plugins[t]}})}function Ps(e=!1){typeof window>"u"||(window.CapacitorUtils=window.CapacitorUtils||{},window.Capacitor!==void 0&&!e?Ds(window):window.cordova!==void 0&&qs(window))}var Je;(function(e){e.Documents="DOCUMENTS",e.Data="DATA",e.Library="LIBRARY",e.Cache="CACHE",e.External="EXTERNAL",e.ExternalStorage="EXTERNAL_STORAGE",e.ExternalCache="EXTERNAL_CACHE",e.LibraryNoCloud="LIBRARY_NO_CLOUD",e.Temporary="TEMPORARY"})(Je||(Je={}));var Ke;(function(e){e.UTF8="utf8",e.ASCII="ascii",e.UTF16="utf16"})(Ke||(Ke={}));const ea=pe("Filesystem",{web:()=>Ie(()=>import("./web-CjaxcbxK.js"),[],import.meta.url).then(e=>new e.FilesystemWeb)});Ps();const Cs=pe("Share",{web:()=>Ie(()=>import("./web-BPQexZlO.js"),[],import.meta.url).then(e=>new e.ShareWeb)});async function Fs(){const e=await yn(),a=JSON.stringify(e,null,2),t=`JFinanzas-backup-${W()}.json`;if(ce.isNativePlatform()){const d=await ea.writeFile({path:t,data:a,directory:Je.Cache,encoding:Ke.UTF8});let m=!1;try{await ea.writeFile({path:`JFinanzas/${t}`,data:a,directory:Je.Documents,encoding:Ke.UTF8,recursive:!0}),m=!0}catch{m=!1}try{await Cs.share({title:"Copia de seguridad JFinanzas",text:`Respaldo local completo de JFinanzas (${t})`,url:d.uri,dialogTitle:"Guardar o compartir copia de seguridad"})}catch{}return{fileName:t,savedLocation:m?`Documentos/JFinanzas/${t}`:t,counts:Tt(e)}}const n=new Blob([a],{type:"application/json"}),s=URL.createObjectURL(n),i=document.createElement("a");return i.href=s,i.download=t,i.click(),setTimeout(()=>URL.revokeObjectURL(s),1e3),{fileName:t,savedLocation:t,counts:Tt(e)}}function Tt(e){const a=(e==null?void 0:e.tables)||{};return{accounts:(a.accounts||[]).length,planned:(a.planned_items||[]).length,transactions:(a.transactions||[]).length,goals:(a.goals||[]).length,filaments:(a.filaments||[]).length,notes:(a.notes||[]).length}}function Os(e){let a;try{a=JSON.parse(e)}catch{throw new Error("El archivo JSON está dañado o mal formateado")}if(!a||a.app!=="JFinanzas"||!a.tables)throw new Error("Este archivo no corresponde a una copia de seguridad de JFinanzas");return a}async function Bs(e){await gn(e)}function js(e,{onClose:a,onDataWiped:t,onChanged:n,onOpenMoto:s,resyncNotifications:i,initialSubScreen:d="main"}){let m=ft(),u=ht(),v=0,_=d,p=null,b=null;const $=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",a==null||a()},y=()=>{var T,P,L,E,M,o,c,f,S;const A=at.map(F=>`
      <button class="swatch-btn ${u===F.id?"is-active":""}" data-accent-pick="${F.id}">
        <span class="swatch-dot" style="background:${F.swatch};">
          ${u===F.id?x("check",{size:15,strokeWidth:3}):""}
        </span>
        <span>${F.label}</span>
      </button>
    `).join(""),k=v===1?`
      <div class="sheet-backdrop" data-modal-backdrop>
        <div class="modal-center">
          <div style="display:flex;align-items:center;gap:10px;color:var(--danger);margin-bottom:8px;">
            ${x("shield-alert",{size:24})}
            <h3 style="margin:0;font-size:1.05rem;">¿Borrar todos los datos?</h3>
          </div>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin:0 0 16px;">
            Esto eliminará salario, gastos planeados, cuentas, CDT, metas, Mi moto y notas, y volverá a la configuración inicial.
          </p>
          <div class="quick-actions" style="margin-bottom:0;">
            <button class="btn btn--soft" data-wipe-cancel>Cancelar</button>
            <button class="btn btn--danger" data-wipe-next>Sí, continuar</button>
          </div>
        </div>
      </div>
    `:v===2?`
      <div class="sheet-backdrop" data-modal-backdrop>
        <div class="modal-center">
          <div style="display:flex;align-items:center;gap:10px;color:var(--danger);margin-bottom:8px;">
            ${x("trash",{size:22})}
            <h3 style="margin:0;font-size:1.05rem;">Segunda confirmación</h3>
          </div>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin:0 0 12px;">
            Esta acción <strong>no se puede deshacer</strong>. Escribe <strong>BORRAR</strong> para confirmar el borrado total de la base de datos SQLite.
          </p>
          <input id="wipe-confirm-input" class="input" type="text" placeholder="Escribe BORRAR" autocomplete="off" style="margin-bottom:14px;" />
          <div class="quick-actions" style="margin-bottom:0;">
            <button class="btn btn--soft" data-wipe-cancel>Cancelar</button>
            <button class="btn btn--danger" id="wipe-final-btn" disabled style="opacity:0.45;">Borrar todo</button>
          </div>
        </div>
      </div>
    `:"";e.innerHTML=`
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <img src="./assets/wolf-avatar.png" alt="JFinanzas" style="width:36px;height:36px;border-radius:50%;object-fit:cover;" />
              <div>
                <h2 class="sheet-title">Ajustes</h2>
                <div style="font-size:0.74rem;color:var(--text-muted);">JFinanzas · Sin PIN ni huella</div>
              </div>
            </div>
            <button class="icon-btn" data-action="close-settings" aria-label="Cerrar Ajustes">
              ${x("x",{size:20})}
            </button>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Apariencia</h3>
              <span class="section-meta">${m==="light"?"Claro crema":"Modo oscuro"}</span>
            </div>

            <div class="segmented segmented--two" style="margin-bottom:12px;">
              <button class="segmented__btn ${m==="light"?"is-active":""}" data-theme-pick="light">
                ${x("sun",{size:16})} Claro (crema)
              </button>
              <button class="segmented__btn ${m==="dark"?"is-active":""}" data-theme-pick="dark">
                ${x("moon",{size:16})} Oscuro
              </button>
            </div>

            <div style="font-size:0.8rem;font-weight:700;color:var(--text-secondary);">Color principal</div>
            <div class="swatch-grid">${A}</div>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Gestión y herramientas</h3>
              <span class="section-meta">100% offline</span>
            </div>

            <button class="settings-row" data-open-planned>
              <span class="settings-row__left">
                <span class="settings-row__icon">${x("wallet",{size:18})}</span>
                <span>
                  <div class="settings-row__title">Editar salario y gastos planeados</div>
                  <div class="settings-row__desc">Pagos mensuales, semanales o sin fecha fija (ej: gasolina)</div>
                </span>
              </span>
              ${x("chevron-right",{size:18})}
            </button>

            <button class="settings-row" data-open-moto>
              <span class="settings-row__left">
                <span class="settings-row__icon" style="color:#2B60C9;">${x("bike",{size:18})}</span>
                <span>
                  <div class="settings-row__title">Mi moto</div>
                  <div class="settings-row__desc">Cambios por pieza (con km), SOAT y tecnomecánica</div>
                </span>
              </span>
              ${x("chevron-right",{size:18})}
            </button>

            

            

            <button class="settings-row" data-open-backup>
              <span class="settings-row__left">
                <span class="settings-row__icon">${x("download",{size:18})}</span>
                <span>
                  <div class="settings-row__title">Copia de seguridad (Exportar / Importar)</div>
                  <div class="settings-row__desc">Respaldo completo local en archivo JSON (cuentas, metas y notas)</div>
                </span>
              </span>
              ${x("chevron-right",{size:18})}
            </button>
          </div>

          <div class="card" style="border-color:var(--danger-border);">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title" style="color:var(--danger);">Zona de peligro</h3>
              <span class="section-meta">Doble confirmación</span>
            </div>
            <button class="btn btn--danger-outline btn--block" data-action="start-wipe">
              ${x("trash",{size:18})} Borrar todos los datos
            </button>
          </div>

          <div style="text-align:center;font-size:0.76rem;color:var(--text-muted);padding:8px 0 12px;">
            Control de gastos · JFinanzas Web · Finanzas personales<br />100% local en tu navegador (tus datos no salen de tu dispositivo)
          </div>
        </div>
      </div>
      ${k}
    `,(T=e.querySelector('[data-action="close-settings"]'))==null||T.addEventListener("click",$),(P=e.querySelector("[data-open-planned]"))==null||P.addEventListener("click",()=>{_="planned",g()}),(L=e.querySelector("[data-open-moto]"))==null||L.addEventListener("click",()=>{$(),s==null||s()}),(E=e.querySelector("[data-open-calc3d]"))==null||E.addEventListener("click",()=>{_="calc3d",g()}),(M=e.querySelector("[data-open-notifs]"))==null||M.addEventListener("click",()=>{_="notifications",g()}),(o=e.querySelector("[data-open-backup]"))==null||o.addEventListener("click",()=>{_="backup",g()}),e.querySelectorAll("[data-theme-pick]").forEach(F=>{F.addEventListener("click",async()=>{m=F.dataset.themePick,await Ve(m,u),g()})}),e.querySelectorAll("[data-accent-pick]").forEach(F=>{F.addEventListener("click",async()=>{u=F.dataset.accentPick,await Ve(m,u),g()})}),(c=e.querySelector('[data-action="start-wipe"]'))==null||c.addEventListener("click",()=>{v=1,g()}),(f=e.querySelector("[data-wipe-cancel]"))==null||f.addEventListener("click",()=>{v=0,g()}),(S=e.querySelector("[data-wipe-next]"))==null||S.addEventListener("click",()=>{v=2,g(),setTimeout(()=>{var F;return(F=e.querySelector("#wipe-confirm-input"))==null?void 0:F.focus()},80)});const r=e.querySelector("#wipe-confirm-input"),N=e.querySelector("#wipe-final-btn");r&&N&&(r.addEventListener("input",()=>{const F=r.value.trim().toUpperCase()==="BORRAR";N.disabled=!F,N.style.opacity=F?"1":"0.45"}),N.addEventListener("click",async()=>{await vn(),await Ve("light","blue",{persistDb:!0}),$(),U("Todos los datos fueron borrados"),t==null||t()}))},l=()=>{{_="main",y();return}},h=async()=>{var r,N,T;const k=await En()==="granted";e.innerHTML=`
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <button class="icon-btn" data-back-main aria-label="Volver">${x("chevron-left",{size:20})}</button>
              <h2 class="sheet-title">Notificaciones y Xiaomi</h2>
            </div>
          </div>

          <div class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
              <strong>Estado del permiso</strong>
              <span class="day-group__badge ${k?"day-group__badge--accent":"day-group__badge--danger"}">
                ${k?"Permitido":"Pendiente / Bloqueado"}
              </span>
            </div>
            <p style="font-size:0.81rem;color:var(--text-secondary);margin:0 0 12px;">
              JFinanzas programa avisos locales 100% sin internet: <strong>día antes y mismo día</strong> para pagos, salario y vencimientos de CDT (ajustando días 29–31 al último día en meses cortos), <strong>SOAT y tecnomecánica</strong> (30 y 7 días antes) y tus <strong>recordatorios de Notas</strong>.
            </p>
            <div class="quick-actions" style="margin-bottom:8px;">
              <button class="btn btn--primary" id="notif-req-btn">${x("bell",{size:16})} Activar / Reprogramar</button>
              <button class="btn btn--soft" id="notif-test-btn">Probar aviso</button>
            </div>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Guía para Xiaomi Redmi Note 15 Pro 5G</h3>
              <span class="section-meta">HyperOS / MIUI</span>
            </div>
            <p style="font-size:0.81rem;color:var(--text-secondary);margin:0 0 10px;">
              Xiaomi suele suspender apps en segundo plano para ahorrar batería. Sigue estos 4 pasos una sola vez para que tus avisos lleguen siempre a tiempo:
            </p>
            <ol style="margin:0;padding-left:18px;font-size:0.82rem;color:var(--text-primary);display:flex;flex-direction:column;gap:8px;">
              <li>Abre <strong>Ajustes del celular → Aplicaciones → Administrar aplicaciones → JFinanzas</strong>.</li>
              <li>Entra a <strong>Ahorro de batería</strong> y elige <strong>Sin restricciones</strong>.</li>
              <li>Activa <strong>Inicio automático en segundo plano</strong>.</li>
              <li>Entra a <strong>Notificaciones</strong> y verifica que estén activas <strong>Mostrar notificaciones</strong> y <strong>Notificaciones flotantes</strong>.</li>
            </ol>
          </div>
        </div>
      </div>
    `,(r=e.querySelector("[data-back-main]"))==null||r.addEventListener("click",()=>{_="main",g()}),(N=e.querySelector("#notif-req-btn"))==null||N.addEventListener("click",async()=>{if(!await Dt()){U("Activa el permiso de notificaciones en los Ajustes del celular"),g();return}const L=await(i==null?void 0:i());U(`Notificaciones activas (${(L==null?void 0:L.scheduled)??0} avisos programados)`),g()}),(T=e.querySelector("#notif-test-btn"))==null||T.addEventListener("click",async()=>{const P=await $n();U(P?"Notificación de prueba enviada (llegará en 2–3 segundos)":"Permiso denegado")})},w=()=>{var r,N,T,P,L;const A=b?(()=>{const E=Tt(b);return`
            <div class="sheet-backdrop" data-imp-cancel>
              <div class="modal-center" data-imp-stop>
                <h3 style="margin:0 0 8px;font-size:1.05rem;">¿Restaurar copia de seguridad?</h3>
                <p style="font-size:0.82rem;color:var(--text-secondary);margin:0 0 10px;">
                  Se reemplazarán los datos actuales por los del respaldo:
                </p>
                <div class="kpi-box" style="font-size:0.79rem;margin-bottom:14px;">
                  Cuentas: <strong>${E.accounts}</strong> · Planeados: <strong>${E.planned}</strong><br />
                  Movimientos: <strong>${E.transactions}</strong> · Metas: <strong>${E.goals}</strong><br />
                  ${`Notas: <strong>${E.notes}</strong>`}
                </div>
                <div class="quick-actions" style="margin-bottom:0;">
                  <button class="btn btn--soft" data-imp-cancel>Cancelar</button>
                  <button class="btn btn--primary" id="imp-confirm-btn">${x("check",{size:16})} Restaurar</button>
                </div>
              </div>
            </div>
          `})():"";e.innerHTML=`
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <button class="icon-btn" data-back-main aria-label="Volver">${x("chevron-left",{size:20})}</button>
              <h2 class="sheet-title">Copia de seguridad</h2>
            </div>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Exportar respaldo local</h3>
              <span class="section-meta">JSON offline</span>
            </div>
            <p style="font-size:0.82rem;color:var(--text-secondary);margin:0 0 12px;">
              Guarda una copia completa de tus cuentas, CDT, salario, gastos planeados, movimientos, metas, Mi moto y Notas.
            </p>
            <button class="btn btn--primary btn--block" id="bk-export-btn">
              ${x("download",{size:18})} Exportar copia de seguridad
            </button>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Importar respaldo</h3>
              <span class="section-meta">Restauración completa</span>
            </div>
            <p style="font-size:0.82rem;color:var(--text-secondary);margin:0 0 12px;">
              Selecciona un archivo <code>JFinanzas-backup-....json</code> previamente exportado para restaurar todos tus datos sin internet.
            </p>
            <input id="bk-file-input" type="file" accept=".json,application/json" style="display:none;" />
            <button class="btn btn--soft btn--block" id="bk-import-btn">
              ${x("upload",{size:18})} Seleccionar archivo de respaldo
            </button>
          </div>
        </div>
      </div>
      ${A}
    `,(r=e.querySelector("[data-back-main]"))==null||r.addEventListener("click",()=>{_="main",b=null,g()}),(N=e.querySelector("#bk-export-btn"))==null||N.addEventListener("click",async()=>{try{const E=await Fs();U(`Respaldo creado: ${E.savedLocation}`,3600)}catch(E){U((E==null?void 0:E.message)||"No se pudo exportar la copia de seguridad")}});const k=e.querySelector("#bk-file-input");(T=e.querySelector("#bk-import-btn"))==null||T.addEventListener("click",()=>{k==null||k.click()}),k==null||k.addEventListener("change",async()=>{var M;const E=(M=k.files)==null?void 0:M[0];if(E)try{const o=await E.text();b=Os(o),g()}catch(o){U((o==null?void 0:o.message)||"Archivo de respaldo inválido")}}),b&&(e.querySelectorAll("[data-imp-cancel]").forEach(E=>{E.addEventListener("click",()=>{b=null,g()})}),(P=e.querySelector("[data-imp-stop]"))==null||P.addEventListener("click",E=>E.stopPropagation()),(L=e.querySelector("#imp-confirm-btn"))==null||L.addEventListener("click",async()=>{try{await Bs(b),b=null,await ba(),m=ft(),u=ht(),await(i==null?void 0:i()),n==null||n(),U("Copia de seguridad restaurada correctamente"),$()}catch(E){U((E==null?void 0:E.message)||"Error al restaurar copia de seguridad")}}))},q=async()=>{var P,L,E,M,o,c;const[A,k]=await Promise.all([At(),ra()]),r=new Map(k.map(f=>[f.id,f])),N=A.length>0?A.map(f=>{const S=r.get(f.category_id)||{color:"#64748B",icon:"wallet",name:f.name},F=f.frequency==="weekly"?`Semanal (${Te(f.weekday)}) · ${C(f.weekly_base||Math.round(f.amount/4.33))}/sem`:f.pay_day?`Mensual · Día ${f.pay_day}`:"Mensual · Sin fecha fija";return`
                <button class="tx-item" style="width:100%;text-align:left;" data-plan-edit="${f.id}">
                  <div class="tx-icon" style="background:${S.color};">${x(S.icon,{size:18})}</div>
                  <div class="tx-body">
                    <div class="tx-title">${f.name}</div>
                    <div class="tx-sub">${F}</div>
                  </div>
                  <div class="tx-right">
                    <span class="tx-amount ${f.type==="income"?"tx-amount--income":"tx-amount--expense"}">${C(f.amount)}</span>
                  </div>
                </button>
              `}).join(""):'<div class="card card--subtle" style="text-align:center;color:var(--text-secondary);">No hay salario ni gastos planeados.</div>';let T="";if(p){const f=p,S=f._uiFreq||(f.frequency==="weekly"?"weekly":f.pay_day?"monthly_dated":"monthly_undated"),F=S==="weekly",I=S==="monthly_undated",B=F?f.weekly_base||Math.round((f.amount||0)/4.33):f.amount||0,K=k.filter(Y=>!Y.id.startsWith("j3d_")&&Y.id!=="cdt_yield"&&Y.type===f.type).map(Y=>`<option value="${Y.id}" ${Y.id===f.category_id?"selected":""}>${Y.name}</option>`).join("");T=`
        <div class="sheet-backdrop" data-plan-modal-close>
          <div class="sheet" data-plan-modal-stop>
            <div class="sheet-header">
              <h3 class="sheet-title">${f.id?"Editar planeado":"Nuevo gasto planeado"}</h3>
              <button class="icon-btn" data-plan-modal-close>${x("x",{size:18})}</button>
            </div>

            <div class="field">
              <label>Nombre</label>
              <input id="pl-name" class="input" type="text" placeholder="Ej: Gasolina, Alquiler, Netflix..." value="${(f.name||"").replace(/"/g,"&quot;")}" />
            </div>

            <div class="field">
              <label>Categoría</label>
              <select id="pl-cat" class="input">${K}</select>
            </div>

            <div class="field">
              <label>Frecuencia</label>
              <select id="pl-freq" class="input">
                <option value="monthly_dated" ${S==="monthly_dated"?"selected":""}>Mensual con día fijo</option>
                <option value="monthly_undated" ${S==="monthly_undated"?"selected":""}>Sin fecha fija (presupuesto mensual, ej: gasolina)</option>
                <option value="weekly" ${S==="weekly"?"selected":""}>Semanal (aparece cada semana · × 4,33)</option>
              </select>
            </div>

            <div class="field">
              <label id="pl-amt-label">${F?"Valor semanal (COP$)":"Valor mensual (COP$)"}</label>
              <input id="pl-amt" class="input" type="text" inputmode="numeric" value="${B>0?H(B):""}" />
            </div>

            ${F?`
              <div class="field">
                <label>Día de la semana</label>
                <select id="pl-weekday" class="input">
                  ${[1,2,3,4,5,6,7].map(Y=>`<option value="${Y}" ${Number(f.weekday||1)===Y?"selected":""}>${Te(Y)}</option>`).join("")}
                </select>
              </div>
            `:I?`
              <div class="card card--subtle" style="font-size:0.79rem;color:var(--text-secondary);margin-bottom:10px;">
                Sin fecha fija: se muestra en <strong>Presupuesto → Planeado vs Gastado</strong> durante todo el mes sin recordatorios de día específico.
              </div>
            `:`
              <div class="field">
                <label>Día del mes (1–31)</label>
                <input id="pl-day" class="input" type="number" inputmode="numeric" min="1" max="31" value="${f.pay_day||""}" />
              </div>
            `}

            <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
              ${f.id?`<button class="btn btn--danger-outline" id="pl-delete">${x("trash",{size:16})} Borrar</button>`:'<button class="btn btn--soft" data-plan-modal-close>Cancelar</button>'}
              <button class="btn btn--primary" id="pl-save">${x("check",{size:17})} Guardar</button>
            </div>
          </div>
        </div>
      `}if(e.innerHTML=`
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <button class="icon-btn" data-back-main aria-label="Volver">${x("chevron-left",{size:20})}</button>
              <h2 class="sheet-title">Salario y gastos planeados</h2>
            </div>
            <button class="btn btn--primary btn--sm" data-plan-add>+ Nuevo</button>
          </div>

          <p style="font-size:0.8rem;color:var(--text-secondary);margin:0 0 12px;">
            Toca cualquier elemento para modificar su valor, frecuencia o dejarlo sin fecha fija (ideal para gasolina del mes).
          </p>

          <div class="tx-list">${N}</div>
        </div>
      </div>
      ${T}
    `,(P=e.querySelector("[data-back-main]"))==null||P.addEventListener("click",()=>{_="main",p=null,g()}),(L=e.querySelector("[data-plan-add]"))==null||L.addEventListener("click",()=>{p={id:null,name:"",type:"expense",category_id:"transport",amount:0,frequency:"monthly",_uiFreq:"monthly_undated",pay_day:null,weekday:1},g()}),e.querySelectorAll("[data-plan-edit]").forEach(f=>{f.addEventListener("click",()=>{const S=A.find(F=>F.id===f.dataset.planEdit);S&&(p={...S,_uiFreq:S.frequency==="weekly"?"weekly":S.pay_day?"monthly_dated":"monthly_undated"},g())})}),p){e.querySelectorAll("[data-plan-modal-close]").forEach(S=>{S.addEventListener("click",()=>{p=null,g()})}),(E=e.querySelector("[data-plan-modal-stop]"))==null||E.addEventListener("click",S=>S.stopPropagation());const f=e.querySelector("#pl-amt");f==null||f.addEventListener("input",()=>{const S=G(f.value);f.value=S>0?H(S):""}),(M=e.querySelector("#pl-freq"))==null||M.addEventListener("change",S=>{var I,B;p.name=((I=e.querySelector("#pl-name"))==null?void 0:I.value)||p.name,p.category_id=((B=e.querySelector("#pl-cat"))==null?void 0:B.value)||p.category_id,p._uiFreq=S.target.value,p.frequency=S.target.value==="weekly"?"weekly":"monthly";const F=G(f==null?void 0:f.value);p.frequency==="weekly"?p.weekly_base=F:p.amount=F,S.target.value==="monthly_undated"&&(p.pay_day=null),g()}),(o=e.querySelector("#pl-delete"))==null||o.addEventListener("click",async()=>{p.id&&(await nn(p.id),p=null,await(i==null?void 0:i()),U("Elemento planeado eliminado"),n==null||n(),g())}),(c=e.querySelector("#pl-save"))==null||c.addEventListener("click",async()=>{var de,se,ie,Q,j,Z;const S=(((de=e.querySelector("#pl-name"))==null?void 0:de.value)||"").trim(),F=((se=e.querySelector("#pl-cat"))==null?void 0:se.value)||p.category_id,I=((ie=e.querySelector("#pl-freq"))==null?void 0:ie.value)||"monthly_dated",B=I==="weekly"?"weekly":"monthly",V=G((Q=e.querySelector("#pl-amt"))==null?void 0:Q.value);if(!S||V<=0){U("Ingresa un nombre y un valor mayor a COP$0");return}const K=(j=e.querySelector("#pl-day"))==null?void 0:j.value,Y={...p,name:S,category_id:F,frequency:B,amount:V,weekly_base:B==="weekly"?V:null,weekday:B==="weekly"?Number(((Z=e.querySelector("#pl-weekday"))==null?void 0:Z.value)||1):null,pay_day:I==="monthly_dated"&&K?Math.min(31,Math.max(1,Number(K))):null};delete Y._uiFreq,await an(Y),p=null,await(i==null?void 0:i()),U("Planeado guardado y avisos actualizados"),n==null||n(),g()})}},g=()=>{e.classList.add("is-open"),e.setAttribute("aria-hidden","false"),_==="planned"?q():_==="calc3d"?l():_==="notifications"?h():_==="backup"?w():y()};return g(),$}const Oe=[{id:"aceite",label:"Aceite",icon:"wrench",color:"#D97706"},{id:"kit_arrastre",label:"Kit de arrastre",icon:"wrench",color:"#2563EB"},{id:"llantas",label:"Llantas",icon:"bike",color:"#0F766E"},{id:"frenos",label:"Frenos",icon:"shield-alert",color:"#DC2626"},{id:"filtro_aire",label:"Filtro de aire",icon:"sparkles",color:"#0284C7"},{id:"bujia",label:"Bujía",icon:"zap",color:"#7C3AED"},{id:"bateria",label:"Batería",icon:"zap",color:"#059669"},{id:"otro",label:"Otro",icon:"wrench",color:"#475569"}];function ta(e){return Oe.find(a=>a.id===e)||Oe[Oe.length-1]}function Is(e=[]){return[...e].sort((a,t)=>{const n=!a.date_unknown&&a.date?a.date:"",s=!t.date_unknown&&t.date?t.date:"";if(n&&s&&n!==s)return s.localeCompare(n);if(n&&!s)return-1;if(!n&&s)return 1;const i=!a.km_unknown&&a.km!==null&&a.km!==void 0?Number(a.km):-1,d=!t.km_unknown&&t.km!==null&&t.km!==void 0?Number(t.km):-1;return i!==d?d-i:String(t.created_at||"").localeCompare(String(a.created_at||""))})}function zs(e,{onClose:a,onChanged:t,resyncNotifications:n}){let s="bitacora",i=null;const d=()=>{e.classList.remove("is-open"),e.setAttribute("aria-hidden","true"),e.innerHTML="",a==null||a()},m=async()=>{var k,r,N,T,P,L;e.classList.add("is-open"),e.setAttribute("aria-hidden","false");const[u,v,_]=await Promise.all([un(),ua(),ze()]),p=Is(u),b=new Map(v.map(E=>[E.doc_type,E])),$=_.filter(E=>E.type!=="cdt"),y=["soat","tecnomecanica"].filter(E=>{var o;const M=(o=b.get(E))==null?void 0:o.due_date;return M?gt(M)<=30:!1}).length,l=(E,M)=>{const o=b.get(E)||{due_date:null,notes:""},c=o.due_date?gt(o.due_date):null,f=c!==null&&c<=0,S=c!==null&&c>0&&c<=30,F=c===null?"Sin fecha configurada":c<0?`Vencido hace ${Math.abs(c)} días (${ne(o.due_date)})`:c===0?`Vence HOY (${ne(o.due_date)})`:`Faltan ${c} días · Vence ${ne(o.due_date)}`;return`
        <div class="tx-item ${f?"tx-item--alert":""}" style="${S&&!f?"border-color:var(--warning);background:var(--warning-bg);":""}">
          <div class="tx-icon" style="background:${f?"var(--danger)":"#2B60C9"};">
            ${x(E==="soat"?"shield-alert":"wrench",{size:19})}
          </div>
          <div class="tx-body">
            <div class="tx-title">${M}</div>
            <div class="tx-sub ${f?"tx-sub--danger":""}">${F}</div>
            ${o.notes?`<div class="tx-sub">${o.notes}</div>`:""}
          </div>
          <div class="tx-right">
            <button class="btn btn--soft btn--sm" data-moto-edit-doc="${E}">${o.due_date?"Editar":"Definir"}</button>
          </div>
        </div>
      `},h=()=>`
      <div class="section-header" style="margin-top:0;">
        <h3 class="section-title">SOAT y Tecnomecánica</h3>
        <span class="section-meta">Avisos 30d y 7d antes</span>
      </div>
      <div class="tx-list">
        ${l("soat","SOAT")}
        ${l("tecnomecanica","Tecnomecánica")}
      </div>
    `,w=()=>{const E=p.length>0?p.map(M=>{const o=ta(M.type),c=M.date_unknown||!M.date?"Fecha por confirmar":ne(M.date),f=M.date_unknown||!M.date,S=!M.km_unknown&&M.km!==null&&M.km!==void 0&&Number(M.km)>0?`${Number(M.km).toLocaleString("es-CO")} km`:null;return`
                  <article class="card" style="cursor:pointer;margin-bottom:10px;" data-moto-edit-log="${M.id}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
                      <span style="display:inline-flex;align-items:center;gap:8px;font-weight:800;font-size:0.95rem;">
                        <span class="cat-chip" style="background:${o.color};">${x(o.icon,{size:14})}</span>
                        ${o.label}
                      </span>
                      ${M.cost>0?`<strong style="font-variant-numeric:tabular-nums;">${C(M.cost)}</strong>`:""}
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
                      <span class="day-group__badge ${f?"day-group__badge--danger":""}">${c}</span>
                      ${S?`<span class="day-group__badge">${S}</span>`:""}
                      ${M.register_expense?'<span class="day-group__badge day-group__badge--accent">En Transporte</span>':""}
                    </div>
                    ${M.notes?`<div style="font-size:0.84rem;color:var(--text-primary);white-space:pre-line;">${M.notes}</div>`:""}
                  </article>
                `}).join(""):'<div class="card card--subtle" style="text-align:center;font-size:0.84rem;color:var(--text-secondary);">Tu bitácora está vacía. Registra los cambios que le haces a cada pieza, cuándo y a qué kilometraje.</div>';return`
        <button class="btn btn--primary btn--block" style="margin-bottom:14px;" data-moto-add-log>
          ${x("plus",{size:18})} Registrar cambio o mantenimiento
        </button>
        ${E}
      `},q=()=>`<div class="tx-list">${Oe.map(M=>{const o=p.filter(F=>F.type===M.id),c=o[0]||null,f=c?c.date_unknown||!c.date?"Fecha por confirmar":ne(c.date):"Sin registros aún",S=c&&!c.km_unknown&&c.km!==null&&c.km!==void 0&&Number(c.km)>0?` · ${Number(c.km).toLocaleString("es-CO")} km`:"";return`
          <div class="tx-item" ${c?`data-moto-edit-log="${c.id}" style="cursor:pointer;"`:""}>
            <div class="tx-icon" style="background:${M.color};">${x(M.icon,{size:18})}</div>
            <div class="tx-body">
              <div class="tx-title">${M.label}</div>
              <div class="tx-sub">Último cambio: ${f}${S}</div>
              ${c!=null&&c.notes?`<div class="tx-sub" style="color:var(--text-primary);margin-top:2px;">${c.notes}</div>`:""}
            </div>
            <div class="tx-right">
              <span class="day-group__badge">${o.length} ${o.length===1?"vez":"veces"}</span>
            </div>
          </div>
        `}).join("")}</div>`,g=()=>{if(!i)return"";if(i.type==="doc"){const E=i.docType,M=b.get(E)||{due_date:"",notes:""};return`
          <div class="sheet-backdrop" data-mm-close>
            <div class="sheet" data-mm-stop>
              <div class="sheet-header">
                <h3 class="sheet-title">${E==="soat"?"SOAT":"Tecnomecánica"}</h3>
                <button class="icon-btn" data-mm-close>${x("x",{size:18})}</button>
              </div>
              <p style="font-size:0.8rem;color:var(--text-secondary);margin:0 0 12px;">
                Recibirás recordatorio local automático <strong>30 días antes</strong>, <strong>7 días antes</strong> y el día del vencimiento.
              </p>
              <div class="field">
                <label>Fecha de vencimiento</label>
                <input id="mm-doc-date" class="input" type="date" value="${M.due_date||""}" />
              </div>
              <div class="field">
                <label>Notas / aseguradora o CDA (opcional)</label>
                <input id="mm-doc-notes" class="input" type="text" placeholder="Ej: Sura, póliza #..." value="${(M.notes||"").replace(/"/g,"&quot;")}" />
              </div>
              <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
                <button class="btn btn--soft" data-mm-close>Cancelar</button>
                <button class="btn btn--primary" id="mm-doc-save">${x("check",{size:17})} Guardar</button>
              </div>
            </div>
          </div>
        `}if(i.type==="log"){const E=i.draft,M=Number(E.cost||0)>0;return`
          <div class="sheet-backdrop" data-mm-close>
            <div class="sheet" data-mm-stop>
              <div class="sheet-header">
                <h3 class="sheet-title">${E.id?"Editar cambio":"Registrar cambio"}</h3>
                <button class="icon-btn" data-mm-close>${x("x",{size:18})}</button>
              </div>

              <div class="field">
                <label>Pieza / tipo de cambio</label>
                <select id="ml-type" class="input">
                  ${Oe.map(o=>`<option value="${o.id}" ${o.id===E.type?"selected":""}>${o.label}</option>`).join("")}
                </select>
              </div>

              <div class="field">
                <label>Fecha del cambio</label>
                <input id="ml-date" class="input" type="date" value="${E.date||""}" ${E.date_unknown?'disabled style="opacity:0.45;"':""} />
                <label style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:0.78rem;">
                  <input id="ml-date-unk" type="checkbox" ${E.date_unknown?"checked":""} />
                  Fecha desconocida (marcar "por confirmar")
                </label>
              </div>

              <div class="field">
                <label>Repuestos / notas (marca, referencia, detalles)</label>
                <textarea id="ml-notes" class="input" rows="3" placeholder="Ej: Aceite Motul 5100 10W-40 + filtro original..." style="min-height:76px;resize:vertical;">${E.notes||""}</textarea>
              </div>

              <div class="field-grid">
                <div class="field">
                  <label>Kilometraje del cambio (opcional)</label>
                  <input id="ml-km" class="input" type="text" inputmode="numeric" placeholder="Ej: 24.500" value="${E.km?H(E.km):""}" />
                </div>
                <div class="field">
                  <label>Costo (opcional, COP$)</label>
                  <input id="ml-cost" class="input" type="text" inputmode="numeric" placeholder="0" value="${E.cost?H(E.cost):""}" />
                </div>
              </div>

              <div id="ml-exp-wrap" class="card card--subtle" style="display:${M?"block":"none"};margin-top:6px;">
                <label style="display:flex;align-items:center;gap:10px;font-size:0.84rem;font-weight:800;margin-bottom:${E.register_expense?"10px":"0"};">
                  <input id="ml-reg-exp" type="checkbox" ${E.register_expense?"checked":""} style="width:20px;height:20px;" />
                  Registrar como gasto de Transporte (sin duplicar)
                </label>
                <div id="ml-exp-fields" style="display:${E.register_expense?"block":"none"};">
                  <div class="field">
                    <label>Cuenta</label>
                    <select id="ml-exp-acc" class="input">
                      ${$.map(o=>`<option value="${o.id}" ${o.id===E.account_id?"selected":""}>${o.name} (${C(o.balance)})</option>`).join("")}
                    </select>
                  </div>
                  <div class="field" style="margin-bottom:0;">
                    <label>Fecha del gasto</label>
                    <input id="ml-exp-date" class="input" type="date" value="${E.expense_date||(!E.date_unknown&&E.date?E.date:W())}" />
                  </div>
                </div>
              </div>

              <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
                ${E.id?`<button class="btn btn--danger-outline" id="ml-del">${x("trash",{size:16})} Borrar</button>`:'<button class="btn btn--soft" data-mm-close>Cancelar</button>'}
                <button class="btn btn--primary" id="ml-save">${x("check",{size:17})} Guardar</button>
              </div>
            </div>
          </div>
        `}return""},A=s==="historial"?q():s==="docs"?h():w();if(e.innerHTML=`
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="cat-chip" style="width:38px;height:38px;border-radius:12px;background:#2B60C9;">${x("bike",{size:21})}</span>
              <div>
                <h2 class="sheet-title">Mi moto</h2>
                <div style="font-size:0.74rem;color:var(--text-muted);">Cambios por pieza, SOAT y tecnomecánica</div>
              </div>
            </div>
            <button class="icon-btn" data-moto-close aria-label="Cerrar Mi moto">${x("x",{size:20})}</button>
          </div>

          <div class="segmented" role="tablist">
            <button class="segmented__btn ${s==="bitacora"?"is-active":""}" data-moto-tab="bitacora">Bitácora (${u.length})</button>
            <button class="segmented__btn ${s==="historial"?"is-active":""}" data-moto-tab="historial">Por pieza</button>
            <button class="segmented__btn ${s==="docs"?"is-active":""}" data-moto-tab="docs">
              SOAT y Tecno
              ${y>0?`<span class="seg-count-badge">${y}</span>`:""}
            </button>
          </div>

          ${A}
        </div>
      </div>
      ${g()}
    `,(k=e.querySelector("[data-moto-close]"))==null||k.addEventListener("click",d),e.querySelectorAll("[data-moto-tab]").forEach(E=>{E.addEventListener("click",()=>{s=E.dataset.motoTab,m()})}),e.querySelectorAll("[data-moto-edit-doc]").forEach(E=>{E.addEventListener("click",()=>{i={type:"doc",docType:E.dataset.motoEditDoc},m()})}),(r=e.querySelector("[data-moto-add-log]"))==null||r.addEventListener("click",()=>{var E;i={type:"log",draft:{id:null,type:"aceite",date:W(),date_unknown:!1,km:"",notes:"",cost:0,register_expense:!1,account_id:((E=$[0])==null?void 0:E.id)||"",expense_date:W()}},m()}),e.querySelectorAll("[data-moto-edit-log]").forEach(E=>{E.addEventListener("click",()=>{var o;const M=u.find(c=>c.id===E.dataset.motoEditLog);M&&(i={type:"log",draft:{...M,km:!M.km_unknown&&M.km?M.km:"",date_unknown:!!M.date_unknown,register_expense:!!M.register_expense,account_id:M.account_id||((o=$[0])==null?void 0:o.id)||""}},m())})}),i&&(e.querySelectorAll("[data-mm-close]").forEach(E=>{E.addEventListener("click",()=>{i=null,m()})}),(N=e.querySelector("[data-mm-stop]"))==null||N.addEventListener("click",E=>E.stopPropagation()),i.type==="doc"&&((T=e.querySelector("#mm-doc-save"))==null||T.addEventListener("click",async()=>{var o,c;const E=((o=e.querySelector("#mm-doc-date"))==null?void 0:o.value)||null,M=((c=e.querySelector("#mm-doc-notes"))==null?void 0:c.value)||"";await bn({doc_type:i.docType,due_date:E,notes:M}),i=null,await(n==null?void 0:n()),U("Guardado · Recordatorios 30d y 7d antes programados"),m()})),i.type==="log")){const E=i.draft,M=e.querySelector("#ml-date"),o=e.querySelector("#ml-date-unk"),c=e.querySelector("#ml-km"),f=e.querySelector("#ml-cost"),S=e.querySelector("#ml-exp-wrap"),F=e.querySelector("#ml-reg-exp"),I=e.querySelector("#ml-exp-fields");o==null||o.addEventListener("change",()=>{E.date_unknown=o.checked,M&&(M.disabled=E.date_unknown,M.style.opacity=E.date_unknown?"0.45":"1")}),c==null||c.addEventListener("input",()=>{const B=G(c.value);E.km=B,c.value=B>0?H(B):""}),f==null||f.addEventListener("input",()=>{const B=G(f.value);E.cost=B,f.value=B>0?H(B):"",S&&(S.style.display=B>0?"block":"none")}),F==null||F.addEventListener("change",()=>{E.register_expense=F.checked,I&&(I.style.display=E.register_expense?"block":"none")}),(P=e.querySelector("#ml-del"))==null||P.addEventListener("click",async()=>{E.id&&(await pn(E.id),i=null,t==null||t(),U("Registro eliminado"),m())}),(L=e.querySelector("#ml-save"))==null||L.addEventListener("click",async()=>{var oe,ee,be,Ae;const B=((oe=e.querySelector("#ml-type"))==null?void 0:oe.value)||"otro",V=!!(o!=null&&o.checked),K=V?null:(M==null?void 0:M.value)||null,Y=G(c==null?void 0:c.value)||null,de=((ee=e.querySelector("#ml-notes"))==null?void 0:ee.value)||"",se=G(f==null?void 0:f.value)||null,ie=!!(se&&se>0&&(F!=null&&F.checked)),Q=((be=e.querySelector("#ml-exp-acc"))==null?void 0:be.value)||null,j=((Ae=e.querySelector("#ml-exp-date"))==null?void 0:Ae.value)||K||W(),Z=ta(B);await mn({id:E.id,type:B,date:K,date_unknown:V||!K,km:Y,km_unknown:!Y,notes:de,workshop:"",cost:se,register_expense:ie,account_id:ie?Q:null,expense_date:ie?j:null},{typeLabel:Z.label}),i=null,t==null||t(),U(ie?"Cambio y gasto de Transporte guardados":"Cambio guardado"),m()})}};return m(),d}const aa=[{id:"patrimonio",label:"Cuentas",icon:"wallet"},{id:"metas",label:"Metas",icon:"target"},{id:"movimientos",label:"Movimientos",icon:"movements",center:!0},{id:"notas",label:"Notas",icon:"note"}];let ge="movimientos",$e=null,Be=!1;const ue=document.getElementById("view-container"),qe=document.getElementById("bottom-nav"),Pt=document.getElementById("overlay-root");function Us(e){$e=e}async function Ue(){try{const[e,a,t,n]=await Promise.all([At(),ze(),la(),ua()]);return await wn({plannedItems:e,accounts:a,notes:t,motoDocs:n})}catch{return{scheduled:0,granted:!1}}}function _a(){$e=zs(Pt,{onClose:()=>{$e=null},onChanged:()=>{Le()},resyncNotifications:Ue})}function Hs(){$e=js(Pt,{onClose:()=>{$e=null},onDataWiped:()=>{Ea()},onChanged:()=>{Le()},onOpenMoto:()=>{_a()},resyncNotifications:Ue})}function Qe(){qe.style.display="grid",qe.classList.toggle("bottom-nav--four",aa.length===4),qe.innerHTML=aa.map(e=>`
    <button
      class="nav-item ${e.center?"nav-item--center":""} ${ge===e.id?"is-active":""}"
      data-tab="${e.id}"
      aria-label="${e.label}"
      aria-current="${ge===e.id?"page":"false"}"
    >
      <span class="nav-item__icon">${x(e.icon,{size:e.center?21:19,strokeWidth:2.1})}</span>
      <span>${e.label}</span>
    </button>
  `).join(""),qe.querySelectorAll("[data-tab]").forEach(e=>{e.addEventListener("click",()=>{ge!==e.dataset.tab&&(ge=e.dataset.tab,Qe(),Le(),ue.scrollTop=0)})})}async function Le(){const e={openSettings:Hs,openMoto:_a,overlayRoot:Pt,setCloseOverlay:Us,resyncNotifications:Ue};switch(ge){case"patrimonio":await va(ue,e);break;case"metas":await ha(ue,e);break;case"julifor3d":await $t(ue,e);break;case"notas":await wt(ue,e);break;case"movimientos":default:await $t(ue,e);break}}function Ea(){Be=!0,qe.style.display="none",vs(ue,{onCompleted:async()=>{Be=!1,ge="movimientos",Qe(),await Le(),await Ue(),ue.scrollTop=0}})}async function Gs(){await X(),await Promise.all([ba(),fn()]),await Xa()?(Be=!1,Qe(),await Le(),Ue()):Ea(),ce.isNativePlatform()&&Ut.addListener("backButton",({canGoBack:a})=>{if($e){$e();return}if(Be){const t=ue.querySelector("[data-modal-close]");if(t){t.click();return}const n=ue.querySelector("[data-ob-back]");if(n&&!n.classList.contains("ob-back-btn--hidden")){n.click();return}}if(!Be&&ge!=="movimientos"){ge="movimientos",Qe(),Le();return}a||Ut.exitApp()})}Gs();export{Ke as E,kt as W,qa as b};
