var le=globalThis,ce=le.ShadowRoot&&(le.ShadyCSS===void 0||le.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,ye=Symbol(),Je=new WeakMap,X=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==ye)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(ce&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=Je.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&Je.set(e,t))}return t}toString(){return this.cssText}},Qe=n=>new X(typeof n=="string"?n:n+"",void 0,ye),we=(n,...t)=>{let e=n.length===1?n[0]:t.reduce((s,i,o)=>s+(r=>{if(r._$cssResult$===!0)return r.cssText;if(typeof r=="number")return r;throw Error("Value passed to 'css' function must be a 'css' function result: "+r+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+n[o+1],n[0]);return new X(e,n,ye)},Ze=(n,t)=>{if(ce)n.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=le.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,n.appendChild(s)}},xe=ce?n=>n:n=>n instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return Qe(e)})(n):n;var{is:Ft,defineProperty:Wt,getOwnPropertyDescriptor:Kt,getOwnPropertyNames:Bt,getOwnPropertySymbols:jt,getPrototypeOf:Vt}=Object,de=globalThis,et=de.trustedTypes,qt=et?et.emptyScript:"",Gt=de.reactiveElementPolyfillSupport,J=(n,t)=>n,ke={toAttribute(n,t){switch(t){case Boolean:n=n?qt:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,t){let e=n;switch(t){case Boolean:e=n!==null;break;case Number:e=n===null?null:Number(n);break;case Object:case Array:try{e=JSON.parse(n)}catch{e=null}}return e}},st=(n,t)=>!Ft(n,t),tt={attribute:!0,type:String,converter:ke,reflect:!1,useDefault:!1,hasChanged:st};Symbol.metadata??=Symbol("metadata"),de.litPropertyMetadata??=new WeakMap;var O=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=tt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&Wt(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:o}=Kt(this.prototype,t)??{get(){return this[e]},set(r){this[e]=r}};return{get:i,set(r){let c=i?.call(this);o?.call(this,r),this.requestUpdate(t,c,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??tt}static _$Ei(){if(this.hasOwnProperty(J("elementProperties")))return;let t=Vt(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(J("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(J("properties"))){let e=this.properties,s=[...Bt(e),...jt(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(xe(i))}else t!==void 0&&e.push(xe(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Ze(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let o=(s.converter?.toAttribute!==void 0?s.converter:ke).toAttribute(e,s.type);this._$Em=t,o==null?this.removeAttribute(i):this.setAttribute(i,o),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let o=s.getPropertyOptions(i),r=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:ke;this._$Em=i;let c=r.fromAttribute(e,o.type);this[i]=c??this._$Ej?.get(i)??c,this._$Em=null}}requestUpdate(t,e,s,i=!1,o){if(t!==void 0){let r=this.constructor;if(i===!1&&(o=this[t]),s??=r.getPropertyOptions(t),!((s.hasChanged??st)(o,e)||s.useDefault&&s.reflect&&o===this._$Ej?.get(t)&&!this.hasAttribute(r._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:o},r){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,r??e??this[t]),o!==!0||r!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,o]of this._$Ep)this[i]=o;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,o]of s){let{wrapped:r}=o,c=this[i];r!==!0||this._$AL.has(i)||c===void 0||this.C(i,void 0,o,c)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};O.elementStyles=[],O.shadowRootOptions={mode:"open"},O[J("elementProperties")]=new Map,O[J("finalized")]=new Map,Gt?.({ReactiveElement:O}),(de.reactiveElementVersions??=[]).push("2.1.2");var Pe=globalThis,it=n=>n,he=Pe.trustedTypes,nt=he?he.createPolicy("lit-html",{createHTML:n=>n}):void 0,dt="$lit$",I=`lit$${Math.random().toFixed(9).slice(2)}$`,ht="?"+I,Yt=`<${ht}>`,D=document,Z=()=>D.createComment(""),ee=n=>n===null||typeof n!="object"&&typeof n!="function",Me=Array.isArray,Xt=n=>Me(n)||typeof n?.[Symbol.iterator]=="function",$e=`[ 	
\f\r]`,Q=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ot=/-->/g,rt=/>/g,H=RegExp(`>|${$e}(?:([^\\s"'>=/]+)(${$e}*=${$e}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),at=/'/g,lt=/"/g,ut=/^(?:script|style|textarea|title)$/i,Oe=n=>(t,...e)=>({_$litType$:n,strings:t,values:e}),v=Oe(1),Ms=Oe(2),Os=Oe(3),N=Symbol.for("lit-noChange"),m=Symbol.for("lit-nothing"),ct=new WeakMap,U=D.createTreeWalker(D,129);function pt(n,t){if(!Me(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return nt!==void 0?nt.createHTML(t):t}var Jt=(n,t)=>{let e=n.length-1,s=[],i,o=t===2?"<svg>":t===3?"<math>":"",r=Q;for(let c=0;c<e;c++){let l=n[c],u,h,d=-1,f=0;for(;f<l.length&&(r.lastIndex=f,h=r.exec(l),h!==null);)f=r.lastIndex,r===Q?h[1]==="!--"?r=ot:h[1]!==void 0?r=rt:h[2]!==void 0?(ut.test(h[2])&&(i=RegExp("</"+h[2],"g")),r=H):h[3]!==void 0&&(r=H):r===H?h[0]===">"?(r=i??Q,d=-1):h[1]===void 0?d=-2:(d=r.lastIndex-h[2].length,u=h[1],r=h[3]===void 0?H:h[3]==='"'?lt:at):r===lt||r===at?r=H:r===ot||r===rt?r=Q:(r=H,i=void 0);let x=r===H&&n[c+1].startsWith("/>")?" ":"";o+=r===Q?l+Yt:d>=0?(s.push(u),l.slice(0,d)+dt+l.slice(d)+I+x):l+I+(d===-2?c:x)}return[pt(n,o+(n[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},te=class n{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let o=0,r=0,c=t.length-1,l=this.parts,[u,h]=Jt(t,e);if(this.el=n.createElement(u,s),U.currentNode=this.el.content,e===2||e===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(i=U.nextNode())!==null&&l.length<c;){if(i.nodeType===1){if(i.hasAttributes())for(let d of i.getAttributeNames())if(d.endsWith(dt)){let f=h[r++],x=i.getAttribute(d).split(I),w=/([.?@])?(.*)/.exec(f);l.push({type:1,index:o,name:w[2],strings:x,ctor:w[1]==="."?Ae:w[1]==="?"?Ee:w[1]==="@"?Te:j}),i.removeAttribute(d)}else d.startsWith(I)&&(l.push({type:6,index:o}),i.removeAttribute(d));if(ut.test(i.tagName)){let d=i.textContent.split(I),f=d.length-1;if(f>0){i.textContent=he?he.emptyScript:"";for(let x=0;x<f;x++)i.append(d[x],Z()),U.nextNode(),l.push({type:2,index:++o});i.append(d[f],Z())}}}else if(i.nodeType===8)if(i.data===ht)l.push({type:2,index:o});else{let d=-1;for(;(d=i.data.indexOf(I,d+1))!==-1;)l.push({type:7,index:o}),d+=I.length-1}o++}}static createElement(t,e){let s=D.createElement("template");return s.innerHTML=t,s}};function B(n,t,e=n,s){if(t===N)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,o=ee(t)?void 0:t._$litDirective$;return i?.constructor!==o&&(i?._$AO?.(!1),o===void 0?i=void 0:(i=new o(n),i._$AT(n,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=B(n,i._$AS(n,t.values),i,s)),t}var Se=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??D).importNode(e,!0);U.currentNode=i;let o=U.nextNode(),r=0,c=0,l=s[0];for(;l!==void 0;){if(r===l.index){let u;l.type===2?u=new se(o,o.nextSibling,this,t):l.type===1?u=new l.ctor(o,l.name,l.strings,this,t):l.type===6&&(u=new Ce(o,this,t)),this._$AV.push(u),l=s[++c]}r!==l?.index&&(o=U.nextNode(),r++)}return U.currentNode=D,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},se=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=m,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=B(this,t,e),ee(t)?t===m||t==null||t===""?(this._$AH!==m&&this._$AR(),this._$AH=m):t!==this._$AH&&t!==N&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Xt(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==m&&ee(this._$AH)?this._$AA.nextSibling.data=t:this.T(D.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=te.createElement(pt(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let o=new Se(i,this),r=o.u(this.options);o.p(e),this.T(r),this._$AH=o}}_$AC(t){let e=ct.get(t.strings);return e===void 0&&ct.set(t.strings,e=new te(t)),e}k(t){Me(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let o of t)i===e.length?e.push(s=new n(this.O(Z()),this.O(Z()),this,this.options)):s=e[i],s._$AI(o),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=it(t).nextSibling;it(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},j=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,o){this.type=1,this._$AH=m,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=o,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=m}_$AI(t,e=this,s,i){let o=this.strings,r=!1;if(o===void 0)t=B(this,t,e,0),r=!ee(t)||t!==this._$AH&&t!==N,r&&(this._$AH=t);else{let c=t,l,u;for(t=o[0],l=0;l<o.length-1;l++)u=B(this,c[s+l],e,l),u===N&&(u=this._$AH[l]),r||=!ee(u)||u!==this._$AH[l],u===m?t=m:t!==m&&(t+=(u??"")+o[l+1]),this._$AH[l]=u}r&&!i&&this.j(t)}j(t){t===m?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},Ae=class extends j{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===m?void 0:t}},Ee=class extends j{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==m)}},Te=class extends j{constructor(t,e,s,i,o){super(t,e,s,i,o),this.type=5}_$AI(t,e=this){if((t=B(this,t,e,0)??m)===N)return;let s=this._$AH,i=t===m&&s!==m||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,o=t!==m&&(s===m||i);i&&this.element.removeEventListener(this.name,this,s),o&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},Ce=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){B(this,t)}};var Qt=Pe.litHtmlPolyfillSupport;Qt?.(te,se),(Pe.litHtmlVersions??=[]).push("3.3.3");var ft=(n,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let o=e?.renderBefore??null;s._$litPart$=i=new se(t.insertBefore(Z(),o),o,void 0,e??{})}return i._$AI(n),i};var Ie=globalThis,L=class extends O{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=ft(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return N}};L._$litElement$=!0,L.finalized=!0,Ie.litElementHydrateSupport?.({LitElement:L});var Zt=Ie.litElementPolyfillSupport;Zt?.({LitElement:L});(Ie.litElementVersions??=[]).push("4.2.2");var Le="kattio-app-talk";function P(){return window.kattioApp}var ue=class{constructor(t,e){this.hass=t;this.onMessage=e;this.page=crypto.randomUUID();this.conversationId=null;this.lastActive=0;this.stopped=!1;this.onVisibility=()=>{let t=document.visibilityState==="visible";this.send({visible:t,active:t})}}async start(t,e){this.conversationId=t;try{this.unsubscribe=await this.hass().connection.subscribeMessage(s=>this.onMessage(s),{type:"kattio/subscribe",page:this.page,conversation_id:t,app:e}),this.lastActive=Date.now(),this.stopped&&this.stop()}catch(s){console.info("Kattio: no live messages from Home Assistant",s)}document.addEventListener("visibilitychange",this.onVisibility)}async stop(){this.stopped=!0,document.removeEventListener("visibilitychange",this.onVisibility);let t=this.unsubscribe;this.unsubscribe=void 0,await t?.().catch(()=>{})}showing(t){t!==this.conversationId&&(this.conversationId=t,this.send({conversation_id:t,active:!0}))}used(){Date.now()-this.lastActive<2e4||this.send({active:!0})}send(t){this.unsubscribe&&(t.active&&(this.lastActive=Date.now()),this.hass().callWS({type:"kattio/presence",page:this.page,...t}).catch(()=>{}))}},es="/kattio_static/kattio-sw.js",Re="/kattio_static/";function V(){return"serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window&&window.isSecureContext}async function ts(){return await navigator.serviceWorker.getRegistration(Re)??navigator.serviceWorker.register(es,{scope:Re})}async function fe(n){if(!V()||Notification.permission!=="granted")return!1;let e=await(await navigator.serviceWorker.getRegistration(Re))?.pushManager.getSubscription();return e?(await n.callWS({type:"kattio/push/key",endpoint:e.endpoint})).registered:!1}var vt="kattio.push.off",gt="kattio.push.dismissed",ss=7*24*36e5;function mt(n){try{return localStorage.getItem(n)}catch{return null}}function _t(n,t){try{t===null?localStorage.removeItem(n):localStorage.setItem(n,t)}catch{}}function bt(n){let t=()=>{};if(!V()||mt(vt)==="1"||Notification.permission==="denied")return t;if(Notification.permission==="granted")return fe(n()).then(o=>o?void 0:pe(n(),!0)).catch(o=>console.info("Kattio: browser notifications not registered",o)),t;let e=Number(mt(gt)||0);if(Date.now()-e<ss)return t;let s=()=>{document.removeEventListener("pointerup",i,!0),document.removeEventListener("keydown",i,!0)},i=()=>{s(),Notification.requestPermission().then(o=>{if(o==="default"&&_t(gt,String(Date.now())),o==="granted")return pe(n(),!0).catch(r=>console.info("Kattio: browser notifications not registered",r))})};return document.addEventListener("pointerup",i,!0),document.addEventListener("keydown",i,!0),s}async function pe(n,t,e=!0){e&&_t(vt,t?null:"1");let s=await ts(),i=await s.pushManager.getSubscription();if(!t){i&&(await n.callWS({type:"kattio/push/unregister",endpoint:i.endpoint}).catch(()=>{}),await i.unsubscribe());return}if(await Notification.requestPermission()!=="granted")throw new Error("Notifications are blocked for this site in the browser's settings.");let{public_key:o}=await n.callWS({type:"kattio/push/key"}),r=is(o),c=i;c&&!ns(c.options.applicationServerKey,r)&&(await c.unsubscribe(),c=null),c??=await s.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:r});let l=c.toJSON();await n.callWS({type:"kattio/push/register",subscription:{endpoint:l.endpoint,keys:l.keys},label:os()})}function is(n){let t=n.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-n.length%4)%4),e=atob(t),s=new Uint8Array(new ArrayBuffer(e.length));for(let i=0;i<e.length;i++)s[i]=e.charCodeAt(i);return s}function ns(n,t){if(!n)return!1;let e=new Uint8Array(n);return e.length===t.length&&e.every((s,i)=>s===t[i])}function os(){let n=navigator.userAgent,t=/Edg\//.test(n)?"Edge":/Firefox\//.test(n)?"Firefox":/Chrome\//.test(n)?"Chrome":/Safari\//.test(n)?"Safari":"Browser",e=/Android/.test(n)?"Android":/iPhone|iPad/.test(n)?"iOS":/Mac OS/.test(n)?"macOS":/Windows/.test(n)?"Windows":/Linux/.test(n)?"Linux":"";return e?`${t} on ${e}`:t}function He(n){let t=!1,e=!1;return s=>{let i=s.data??{};switch(s.type){case"intent-progress":{let o=i.chat_log_delta;if(!o)break;let r=o.role==="assistant";typeof o.content=="string"&&o.content?(n.onText(o.content,r&&e),e=!0):r&&e&&n.onText("",!0);break}case"intent-end":{if(t)break;let o=i.intent_output??{},r=o.response?.speech?.plain?.speech??"";o.response?.response_type==="error"&&!e?n.onError(r||"The assistant could not answer."):n.onDone({speech:r,conversationId:o.conversation_id??null}),t=!0;break}case"error":t||n.onError(Ue(i)),t=!0;break;case"run-end":t||n.onError("The assistant did not answer."),t=!0;break}return t}}function Ue(n){switch(n.code){case"stt-no-text-recognized":return"I didn't catch that.";case"stt-stream-failed":case"stt-provider-unsupported-metadata":return"I couldn't hear you: speech recognition isn't working.";case"tts-failed":return"I couldn't say the answer out loud.";case"timeout":return"That took too long."}return n.message||n.code||"The assistant could not answer."}function De(n,t){let e={type:"assist_pipeline/run",...t,conversation_id:n.conversationId??null};return n.pipeline&&(e.pipeline=n.pipeline),e}async function yt(n,t,e,s){let i,o=new Promise(h=>i=h),r=He(s),c=h=>{r(h),(h.type==="error"||h.type==="run-end")&&i()},l=De(e,{start_stage:"intent",end_stage:"intent",input:{text:t}}),u;try{u=await n.connection.subscribeMessage(c,l)}catch(h){s.onError(h?.message||"Home Assistant refused the request.");return}await o;try{await u()}catch{}}var wt=n=>{n.replaceChildren();let t=document.createElement("ha-icon");t.setAttribute("icon","mdi:cat"),t.className="face-icon";let e=document.createElement("div");e.className="face-status",n.append(t,e);let s={idle:"",listening:"Listening\u2026",thinking:"Thinking\u2026",speaking:"",error:"Something went wrong"};return{setState(i){n.dataset.state=i,e.textContent=s[i]},setLevel(){},setDark(){},destroy(){n.replaceChildren()}}};var q={BOOT:0,IDLE:1,LISTEN:4,THINK:5,SPEAK:6,ERROR:8},xt={idle:q.IDLE,listening:q.LISTEN,thinking:q.THINK,speaking:q.SPEAK,error:q.ERROR},rs=30,as=12,ls=2,cs=1e3,ds=6,ie;function hs(){if(!ie){let n=new URL(import.meta.url),t=new URL(`kattio-face.wasm${n.search}`,n);ie=(async()=>{let e=await fetch(t);if(!e.ok)throw new Error(`${t.pathname}: HTTP ${e.status}`);return WebAssembly.compile(await e.arrayBuffer())})(),ie.catch(()=>ie=void 0)}return ie}async function us(){let n=await hs(),t,e={clock_time_get:(o,r,c)=>(new DataView(t.buffer).setBigUint64(c,BigInt(Math.round(performance.now()*1e6)),!0),0),fd_close:()=>8,fd_seek:()=>8,fd_write:()=>8},i=(await WebAssembly.instantiate(n,{wasi_snapshot_preview1:e})).exports;return t=i.memory,i._initialize(),i.face_init(Math.random()*4294967295>>>0||1),i}function kt(n){return t=>{t.replaceChildren();let e=document.createElement("canvas");e.className="face-canvas",e.setAttribute("role","img"),e.setAttribute("aria-label","Kattio"),t.append(e);let s=e.getContext("2d"),i,o,r=!1,c="idle",l=!1,u=-1,h=0,d=0,f=0,x=0,w=0,S=!0,R=()=>{if(!i)return;let _=t.getBoundingClientRect(),k=Math.min(window.devicePixelRatio||1,ls),A=Math.max(1,Math.round(_.width*k)),E=Math.max(1,Math.round(_.height*k)),oe=Math.min(1,cs/Math.max(A,E));A=Math.max(1,Math.round(A*oe)),E=Math.max(1,Math.round(E*oe)),!(A===e.width&&E===e.height&&d)&&(e.width=A,e.height=E,d=i.face_resize(A,E),w=0)},F=new ResizeObserver(R);F.observe(t);let _e=()=>{if(!i||!s||!d)return;i.face_render(l?1:0);let _=new Uint8ClampedArray(i.memory.buffer,d,e.width*e.height*4);s.putImageData(new ImageData(_,e.width,e.height),0,0);let k=i.face_glow(l?1:0);k!==u&&(u=k,t.style.setProperty("--face-glow",`#${k.toString(16).padStart(6,"0")}`))},W=_=>{if(r||(f=requestAnimationFrame(W),!i))return;let k=x?Math.min((_-x)/1e3,.25):0;x=_,h=Math.max(0,h-ds*k*h-.02*k),i.face_set_level(h),S=i.face_update(k)!==0||S;let A=1e3/(S||c==="speaking"?rs:as);_-w>=A-2&&(w=_,_e(),S=!1)},K=()=>{i&&(i.face_poke(),S=!0)};return e.addEventListener("click",K),us().then(_=>{r||(i=_,R(),c!=="idle"&&i.face_set_mood(xt[c]),f=requestAnimationFrame(W))},_=>{console.warn("Kattio face: could not load the face engine, showing a simpler one",_),!r&&(F.disconnect(),o=n(t),o.setState(c))}),{setState(_){if(o)return o.setState(_);let k=_!==c;c=_,!(!i||!k)&&(_==="idle"&&i.face_get_mood()===q.BOOT||(i.face_set_mood(xt[_]),S=!0))},setLevel(_){if(o)return o.setLevel(_);h=Math.max(h,Math.min(1,Math.max(0,_)))},setDark(_){if(o)return o.setDark(_);_!==l&&(l=_,u=-1,w=0)},destroy(){r=!0,cancelAnimationFrame(f),F.disconnect(),e.removeEventListener("click",K),o?.destroy(),t.replaceChildren(),t.style.removeProperty("--face-glow")}}}}var M={theme:"auto",start:"text",keepAwake:!1,greeting:"",history:!0,resume:!1,resumeAnyDevice:!1},Ne=300,$t="kattio-panel:settings:v1",ge=(n,t)=>typeof n=="boolean"?n:t;function St(){try{let n=JSON.parse(localStorage.getItem($t)||"null");if(n&&typeof n=="object")return{theme:["auto","light","dark"].includes(n.theme)?n.theme:M.theme,start:["text","speak"].includes(n.start)?n.start:M.start,keepAwake:ge(n.keepAwake,M.keepAwake),greeting:typeof n.greeting=="string"?n.greeting.slice(0,Ne):M.greeting,history:ge(n.history,M.history),resume:ge(n.resume,M.resume),resumeAnyDevice:ge(n.resumeAnyDevice,M.resumeAnyDevice)}}catch{}return{...M}}function At(n){try{return localStorage.setItem($t,JSON.stringify(n)),!0}catch{return!1}}var G=class n{constructor(){this.lock=null;this.wanted=!1;this.onVisible=()=>{document.visibilityState==="visible"&&this.acquire()}}static get supported(){return"wakeLock"in navigator||!!P()?.keepScreenOn}set(t){if(t===this.wanted)return;this.wanted=t;let e=P();if(e?.keepScreenOn)return e.keepScreenOn(t);t?(document.addEventListener("visibilitychange",this.onVisible),this.acquire()):(document.removeEventListener("visibilitychange",this.onVisible),this.lock?.release().catch(()=>{}),this.lock=null)}async acquire(){if(!(!this.wanted||this.lock||!n.supported||document.visibilityState!=="visible"))try{let t=await navigator.wakeLock.request("screen");if(!this.wanted){t.release();return}this.lock=t,t.addEventListener?.("release",()=>{this.lock===t&&(this.lock=null)})}catch{}}},Et="kattio-panel:last:v1";function Tt(n){try{let t=JSON.parse(localStorage.getItem(Et)||"null");if(t&&t.userId===n&&Array.isArray(t.messages))return{conversationId:t.conversationId??null,messages:t.messages}}catch{}return null}function Ct(n,t){try{localStorage.setItem(Et,JSON.stringify({userId:n,...t}))}catch{}}async function Pt(n,t=!1){return(await n.callWS({type:"kattio/history/list",everyone:t})).conversations}function me(n,t){return n.callWS({type:"kattio/history/get",conversation_id:t??null})}function Mt(n,t,e){return n.callWS({type:"kattio/history/save",conversation_id:t,messages:e})}function Ot(n,t){return n.callWS({type:"kattio/history/delete",conversation_id:t})}function It(n,t=Date.now()){let e=new Date(n*1e3),s=(t-e.getTime())/1e3;if(s<60)return"just now";if(s<3600)return`${Math.floor(s/60)} min ago`;let i=new Date(t);i.setHours(0,0,0,0);let o=864e5;return e.getTime()>=i.getTime()?e.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):e.getTime()>=i.getTime()-o?"yesterday":e.getTime()>=i.getTime()-6*o?e.toLocaleDateString([],{weekday:"short"}):e.toLocaleDateString([],{day:"numeric",month:"short"})}function Lt(){let n=new Uint8Array(8);crypto.getRandomValues(n);let t=[...n].map(e=>e.toString(16).padStart(2,"0")).join("");return`kattio-${Date.now().toString(36)}-${t}`}var z=16e3,ps=8e3,fs=3e4,gs=8e3,ms=.02,Rt=250,vs=400,ze=4,ve=8,_s=["stop talking","shut up","bye bye","go back to sleep","hold mund","hold op med at snakke","farvel","g\xE5 i seng"];function bs(n){let t=` ${n.toLowerCase().replace(/[-,.!?]/g," ").replace(/\s+/g," ").trim()} `;return _s.some(e=>t.includes(` ${e} `))}var ys=`
registerProcessor("kattio-mic", class extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
});`;function ws(){let t=new DataView(new ArrayBuffer(1644)),e=(i,o)=>[...o].forEach((r,c)=>t.setUint8(i+c,r.charCodeAt(0)));e(0,"RIFF"),t.setUint32(4,36+800*2,!0),e(8,"WAVEfmt "),t.setUint32(16,16,!0),t.setUint16(20,1,!0),t.setUint16(22,1,!0),t.setUint32(24,8e3,!0),t.setUint32(28,16e3,!0),t.setUint16(32,2,!0),t.setUint16(34,16,!0),e(36,"data"),t.setUint32(40,800*2,!0);let s="";return new Uint8Array(t.buffer).forEach(i=>s+=String.fromCharCode(i)),`data:audio/wav;base64,${btoa(s)}`}function Ht(){return!!navigator.mediaDevices?.getUserMedia&&typeof AudioContext<"u"&&window.isSecureContext}var Fe=class{constructor(t){this.rest=new Float32Array(0);this.pos=0;this.ratio=t/z}push(t){let e=t;this.rest.length&&(e=new Float32Array(this.rest.length+t.length),e.set(this.rest),e.set(t,this.rest.length));let s=this.ratio,i=new Int16Array(Math.max(0,Math.floor((e.length-this.pos)/s))),o=0,r=this.pos;for(;r+s<=e.length&&o<i.length;){let l=Math.floor(r),u=Math.max(l+1,Math.floor(r+s)),h=0;for(let d=l;d<u;d++)h+=e[d];i[o++]=Ut(h/(u-l)),r+=s}let c=Math.floor(r);return this.rest=e.slice(c),this.pos=r-c,i.subarray(0,o)}};function Ut(n){let t=Math.max(-1,Math.min(1,n));return t<0?t*32768:t*32767}var We=class{constructor(){this.chunks=[];this.samples=0}add(t){this.chunks.push(t),this.samples+=t.length;let e=gs/1e3*z;for(;this.chunks.length>1&&this.samples-this.chunks[0].length>=e;)this.samples-=this.chunks.shift().length}last(t){let e=Math.min(this.samples,Math.round(t/1e3*z)),s=new Int16Array(e),i=e;for(let o=this.chunks.length-1;o>=0&&i>0;o--){let r=this.chunks[o],c=Math.min(i,r.length);s.set(r.subarray(r.length-c),i-c),i-=c}return s}};function Dt(n,t,e){let s=new AudioContext;s.resume();let i=new Audio;i.src=ws(),i.play().catch(()=>{});let o;try{let a=s.createMediaElementSource(i);o=s.createAnalyser(),o.fftSize=512,a.connect(o),o.connect(s.destination)}catch{}let r;try{r=new AudioContext({sampleRate:z}),r.resume()}catch{r=void 0}let c,l,u,h=new We,d=!1,f,x=0,w=0,S=0,R=0,F,_e=new Promise(a=>F=a),W,K,_=!1,k=(a,p,b)=>{let g=n.connection.socket;if(!g||g.readyState!==WebSocket.OPEN)return;let y=b?new Uint8Array(b.buffer,b.byteOffset,b.byteLength):new Uint8Array(0),$=new Uint8Array(1+p.length+y.byteLength);$[0]=a,$.set(p,1),$.set(y,1+p.length),g.send($)},A=a=>{W!==void 0&&k(W,[w,x&255],a)},E=a=>{a!==w&&(w=a,A())},oe=a=>{d||(a.type==="ready"?(W=a.handler_id,A()):a.type==="end_of_turn"?a.turn===(x&255)&&f?.open&&w&ze&&Y():a.type==="interrupt"?f?.playing&&Ve((a.ago_ms??0)+vs):a.type==="elsewhere"&&T("elsewhere"))},re=(a,p)=>{a.handlerId!==void 0&&k(a.handlerId,[],p??void 0)},Y=()=>{let a=f;!a||!a.open||(a.open=!1,a.timers.forEach(clearTimeout),E(w&~ze),a.handlerId!==void 0&&re(a,null),a.heard||e.onState("thinking"))},ae=a=>{a.open=!1,a.ended=!0,a.timers.forEach(clearTimeout),a.unsubscribe?.().catch(()=>{})},Ke=()=>{cancelAnimationFrame(R),i.onended=null,i.onerror=null,i.pause(),f?.playing&&(f.playing=!1,E(w&~ve))},T=a=>{d||(d=!0,f&&ae(f),Ke(),i.removeAttribute("src"),l?.disconnect(),u?.disconnect(),c?.getTracks().forEach(p=>p.stop()),w=0,K?.().catch(()=>{}),r?.close().catch(()=>{}),s.close().catch(()=>{}),document.removeEventListener("visibilitychange",Ge),e.onEnd(a),F())},Be=a=>{if(!(d||a!==f||!a.ended||a.playing)){if(a.failed)return T("error");be(0)}},je=(a,p)=>{if(a.playing||d||a!==f)return;a.playing=!0,E(w|ve),i.src=new URL(p,location.href).href;let b=()=>{a.playing&&(a.playing=!1,cancelAnimationFrame(R),E(w&~ve),e.onLevel(0),Be(a))};if(i.onended=b,i.onerror=b,i.play().then(()=>{a.playing&&e.onState("speaking")},()=>{console.warn("Kattio: the browser did not play the answer"),b()}),o){let g=new Uint8Array(o.fftSize),y=()=>{if(!a.playing)return;o.getByteTimeDomainData(g);let $=0;for(let Xe of g)$+=(Xe-128)*(Xe-128);e.onLevel(Math.min(1,Math.sqrt($/g.length)/128*4)),R=requestAnimationFrame(y)};R=requestAnimationFrame(y)}},zt=(a,p)=>{if(d||a!==f||a.ended)return;let b=p.data??{};switch(p.type){case"run-start":a.handlerId=b.runner_data?.stt_binary_handler_id,a.ttsUrl=b.tts_output?.url,a.streamable=!!b.tts_output?.stream_response,a.pending.forEach(g=>re(a,g)),a.pending=[],a.open||re(a,null);break;case"stt-vad-end":Y();break;case"stt-end":{Y(),a.heard=!0;let g=(b.stt_output?.text??"").trim();if(e.onHeard(g),g&&bs(g))return T("dismissed");e.onState("thinking");break}case"intent-progress":b.tts_start_streaming&&a.streamable&&a.ttsUrl&&je(a,a.ttsUrl);break;case"tts-end":b.tts_output?.url&&je(a,b.tts_output.url);break;case"error":if(Y(),b.code==="stt-no-text-recognized")return a.heard||e.onHeard(""),ae(a),T("quiet");a.failed=!0;break}(p.type!=="error"||b.code!=="stt-no-text-recognized")&&a.read(p),(p.type==="run-end"||p.type==="error")&&(a.ended=!0,a.unsubscribe?.().catch(()=>{}),Be(a))},be=a=>{if(d)return;x++;let p={open:!0,pending:a>0?[h.last(a)]:[],heard:!1,streamable:!1,ended:!1,playing:!1,failed:!1,read:He(e),timers:[]};f=p,S=a>0?Rt:0,E(w&ve|ze),e.onTurn(),e.onState("listening"),p.timers.push(window.setTimeout(()=>{p===f&&p.open&&S<Rt&&(ae(p),e.onHeard(""),T("quiet"))},ps),window.setTimeout(Y,fs));let b={sample_rate:z};_&&(b.no_vad=!0);let g=De({pipeline:t.pipeline,conversationId:t.conversationId()},{start_stage:"stt",end_stage:"tts",input:b});n.connection.subscribeMessage(y=>zt(p,y),g).then(y=>{p.unsubscribe=y,(d||p!==f||p.ended)&&y().catch(()=>{})},y=>{p!==f||d||(e.onError(y?.message||Ue({})),T("error"))})},Ve=a=>{let p=f;d||!p?.playing||(Ke(),e.onLevel(0),ae(p),e.onInterrupted(),be(a))},qe=a=>{if(d||!a.length)return;h.add(a);let p=0;for(let y=0;y<a.length;y++)p+=a[y]*a[y];let b=Math.sqrt(p/a.length)/32768;f?.open&&(S=b>=ms?S+a.length/z*1e3:Math.max(0,S-5)),A(a);let g=f;g?.open&&(g.handlerId===void 0?g.pending.push(a):re(g,a))},Ge=()=>{document.visibilityState==="hidden"&&T("hidden")},Ye=async a=>{u=a.createMediaStreamSource(c);let p=a.sampleRate===z?null:new Fe(a.sampleRate),b=g=>{if(p)return qe(p.push(g));let y=new Int16Array(g.length);for(let $=0;$<g.length;$++)y[$]=Ut(g[$]);qe(y)};try{let g=URL.createObjectURL(new Blob([ys],{type:"application/javascript"}));await a.audioWorklet.addModule(g),URL.revokeObjectURL(g);let y=new AudioWorkletNode(a,"kattio-mic");y.port.onmessage=$=>b($.data),l=y}catch{let g=a.createScriptProcessor(2048,1,1);g.onaudioprocess=y=>b(y.inputBuffer.getChannelData(0)),l=g}u.connect(l),l.connect(a.destination)};return(async()=>{e.onState("starting");try{c=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:!0,noiseSuppression:!1,autoGainControl:!0,channelCount:1}})}catch(a){let p=a?.name==="NotAllowedError"||a?.name==="SecurityError";return e.onError(p?"The microphone isn't allowed here. Allow it for Home Assistant (in the browser or the app's settings).":"No microphone was found."),T("error")}if(d)return T("stopped");try{if(!r)throw new Error("no 16 kHz");await Ye(r)}catch{r?.close().catch(()=>{}),r=void 0,l=void 0;try{await Ye(s)}catch(a){return e.onError(`The microphone could not be opened: ${a?.message||a}`),T("error")}}if(!d){if(document.addEventListener("visibilitychange",Ge),t.turnDetection){try{K=await n.connection.subscribeMessage(oe,{type:"kattio/voice/stream"}),_=!0}catch(a){console.warn("Kattio: no turn detection:",a?.message||a?.code||a)}if(d){K?.().catch(()=>{});return}}be(0)}})(),{stop(){T("stopped")},interrupt(){Ve(0)},done:_e}}var Nt="kattio-panel:conversation:v1",xs=100,ks=24,$s=720,Ss=kt(wt),C=1,ne=class extends L{constructor(){super(...arguments);this.narrow=!1;this._messages=[];this._busy=!1;this._draft="";this._settings={...M};this._settingsOpen=!1;this._wide=!1;this._dark=!1;this._conversationId=null;this._follow=!0;this._autoScroll=!1;this._behind=!1;this._smooth=!1;this._touching=!1;this._voicePhase="off";this._started=!1;this._opened=!1;this._historyOpen=!1;this._history=null;this._historyEveryone=!1;this._historyError="";this._confirmDelete=null;this._readOnly=null;this._banner=null;this._pushOn=null;this._pushError="";this._logResize=new ResizeObserver(()=>{this._follow&&this._scrollToEnd(!1)});this._awake=new G;this._resize=new ResizeObserver(([e])=>{let{width:s,height:i}=e.contentRect;this._wide=s>=$s&&s>i*1.05});this._onLive=e=>{if(e.type==="message"&&e.conversation_id&&e.conversation_id===this._conversationId&&!this._readOnly){this._smooth=!0,this._messages=[...this._messages,{id:C++,role:"assistant",text:e.text}],this._save();return}if(e.conversation_id===this._conversationId&&!this._readOnly){this._messages=[...this._messages,{id:C++,role:"assistant",text:e.text}],this._save(!1);return}this._banner=e};this._used=()=>this._live?.used();this._openHistory=()=>{this._historyOpen=!0,this._confirmDelete=null,this._loadHistory(this._historyEveryone)};this._leaveReadOnly=()=>{let e=this._ownAside;this._readOnly=null,this._ownAside=void 0,this._messages=e?.messages??[],this._conversationId=e?.conversationId??null,this._follow=!0,this._behind=!1};this._fitHeight=()=>{let e=window.visualViewport,s=e?e.offsetTop+e.height:window.innerHeight,i=this.getBoundingClientRect().top;this.style.height=`${Math.max(240,Math.round(s-Math.max(0,i)))}px`};this._onWindowKey=e=>{e.key==="Escape"&&(this._settingsOpen?this._settingsOpen=!1:this._historyOpen&&(this._historyOpen=!1))};this._openSettings=()=>{this._settingsOpen=!0,!P()&&V()&&(this._pushOn=null,fe(this.hass).then(e=>this._pushOn=e).catch(()=>this._pushOn=!1))};this._appTalk=()=>{!this._opened||this._readOnly||!this._allowed||P()?.takeTalkRequest?.()&&this._voicePhase==="off"&&this._startTalk()};this._onSpeak=()=>{this._voicePhase==="off"?this._startTalk():this._talk?.stop()};this._onFaceTap=()=>{this._voicePhase==="speaking"&&this._talk?.interrupt()};this._onScroll=()=>{let e=this._log;e&&(e.scrollHeight-e.scrollTop-e.clientHeight<ks?(this._follow=!0,this._autoScroll=!1,this._behind=!1):this._autoScroll||(this._follow=!1))};this._onReaderScroll=()=>{this._autoScroll=!1};this._onWheel=e=>{e.deltaY<0?this._readBack():this._autoScroll=!1};this._onTouch=()=>{this._touching=!0,this._autoScroll=!1};this._onTouchEnd=()=>{this._touching=!1,this._onScroll(),this._follow&&this._scrollToEnd(!1)};this._onLogKey=e=>{["ArrowUp","PageUp","Home"].includes(e.key)?this._readBack():this._autoScroll=!1};this._jump=()=>{this._follow=!0,this._behind=!1,this._scrollToEnd(!0)}}get _config(){return this.panel?.config??{}}get _title(){return this._config.title||"Kattio"}get _allowed(){let e=this._config.users??[];return e.length===0||!!this.hass?.user?.id&&e.includes(this.hass.user.id)}connectedCallback(){super.connectedCallback(),this._settings=St(),this._resize.observe(this),window.addEventListener("keydown",this._onWindowKey),window.addEventListener(Le,this._appTalk),window.addEventListener("resize",this._fitHeight),window.visualViewport?.addEventListener("resize",this._fitHeight),this.addEventListener("pointerdown",this._used),this.addEventListener("keydown",this._used),requestAnimationFrame(this._fitHeight)}disconnectedCallback(){super.disconnectedCallback(),this._resize.disconnect(),this._logResize.disconnect(),this._observedLog=void 0,this._talk?.stop(),window.removeEventListener("keydown",this._onWindowKey),window.removeEventListener(Le,this._appTalk),window.removeEventListener("resize",this._fitHeight),window.visualViewport?.removeEventListener("resize",this._fitHeight),this.removeEventListener("pointerdown",this._used),this.removeEventListener("keydown",this._used),this._live?.stop(),this._live=void 0,this._stopAutoPush?.(),this._stopAutoPush=void 0,this._started=!1,this._awake.set(!1),this._face?.destroy(),this._face=void 0}willUpdate(e){if(!this._started&&this.hass?.user?.id&&(this._started=!0,this._start().finally(()=>{this._opened=!0,this._appTalk(),this._live=new ue(()=>this.hass,this._onLive),this._live.start(this._readOnly?null:this._conversationId,!!P()),P()||(this._stopAutoPush=bt(()=>this.hass))})),e.has("hass")||e.has("_settings")){let s=this._settings.theme;this._dark=s==="dark"||s==="auto"&&!!this.hass?.themes?.darkMode}(e.has("_settings")||e.has("_voicePhase"))&&this._awake.set(this._settings.keepAwake||this._voicePhase!=="off")}updated(e){let s=this._log;s!==this._observedLog&&(this._logResize.disconnect(),s&&this._logResize.observe(s),this._observedLog=s??void 0),this._readOnly||this._live?.showing(this._conversationId),e.has("_messages")&&(this._follow&&!this._touching?this._scrollToEnd(this._smooth):this._messages.length&&(this._behind=!0)),this._smooth=!1;let i=this.renderRoot.querySelector(".face");i&&!this._face?(this._face=Ss(i),this._face.setDark(this._dark),this._face.setState("idle")):!i&&this._face&&(this._face.destroy(),this._face=void 0),e.has("_dark")&&(this._face?.setDark(this._dark),P()?.setTheme?.(this._dark,getComputedStyle(this).backgroundColor))}render(){return this._allowed?v`
      ${this._toolbar(!0)}
      <div class="body">
        <div class="face" aria-hidden="true" @click=${this._onFaceTap}></div>
        <div class="talk">
          <div class="log">
            <div
              class="messages"
              role="log"
              aria-live="polite"
              @scroll=${this._onScroll}
              @wheel=${this._onWheel}
              @touchstart=${this._onTouch}
              @touchend=${this._onTouchEnd}
              @touchcancel=${this._onTouchEnd}
              @pointerdown=${this._onReaderScroll}
              @keydown=${this._onLogKey}
            >
              <div class="column">
                ${this._messages.length===0?this._empty():this._messages.map(e=>this._message(e))}
              </div>
            </div>
            ${this._behind?v`<button class="jump" title="Go to the newest" aria-label="Go to the newest" @click=${this._jump}>
                  <ha-icon icon="mdi:arrow-down"></ha-icon>
                </button>`:m}
          </div>
          ${this._banner?this._bannerBar():m}
          ${this._readOnly?this._readOnlyBar():this._composer()}
        </div>
      </div>
      ${this._settingsOpen?this._settingsSheet():m} ${this._historyOpen?this._historySheet():m}
    `:v`
        ${this._toolbar(!1)}
        <div class="denied">${this._title} is not set up for you. Ask whoever runs this Home Assistant.</div>
      `}_toolbar(e){return v`<div class="toolbar">
      <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
      <div class="title">${this._title}</div>
      ${e&&this._settings.history?v`<button class="icon" title="Conversations" aria-label="Conversations" @click=${this._openHistory}>
            <ha-icon icon="mdi:history"></ha-icon>
          </button>`:m}
      ${e?v`<button
              class="icon"
              title="New conversation"
              aria-label="New conversation"
              ?disabled=${this._busy||this._messages.length===0&&!this._readOnly}
              @click=${this._newConversation}
            >
              <ha-icon icon="mdi:message-plus-outline"></ha-icon>
            </button>
            <button class="icon" title="Settings" aria-label="Settings" @click=${this._openSettings}>
              <ha-icon icon="mdi:cog-outline"></ha-icon>
            </button>`:m}
    </div>`}get _defaultGreeting(){return`Hi, I'm ${this._title}.
Write or talk to me below. You can pet me too.`}_empty(){let e=this._settings.greeting.trim()||this._defaultGreeting,[s,...i]=e.split(`
`);return v`<div class="empty">
      <div class="empty-title">${s}</div>
      ${i.length?v`<div class="empty-text">${i.join(`
`).trim()}</div>`:m}
    </div>`}_message(e){let s=e.role==="user"?"Listening":"Thinking";return v`<div class="msg ${e.role}">${e.text||(e.pending?v`<span class="dots" aria-label=${s}><i></i><i></i><i></i></span>`:m)}</div>`}_composer(){let e=!this._busy&&!!this._draft.trim(),s=this._voicePhase,i=Ht(),[o,r]=s==="off"?["mdi:microphone",i?`Talk with ${this._title}`:"Talking needs the microphone, which this browser doesn't allow here"]:s==="listening"?["mdi:microphone","End the conversation"]:["mdi:stop","End the conversation"];return v`<div class="composer">
      <div class="field">
        <button class="icon small" title="Attach (coming later)" aria-label="Attach" disabled>
          <ha-icon icon="mdi:plus"></ha-icon>
        </button>
        <input
          type="text"
          enterkeyhint="send"
          autocomplete="off"
          placeholder="Message ${this._title}"
          aria-label="Message ${this._title}"
          .value=${this._draft}
          @input=${c=>this._draft=c.target.value}
          @keydown=${this._onKey}
        />
        <button class="icon small send" title="Send" aria-label="Send" ?disabled=${!e} @click=${this._send}>
          <ha-icon icon="mdi:send"></ha-icon>
        </button>
      </div>
      <button
        class="icon speak ${s}"
        title=${r}
        aria-label=${r}
        ?disabled=${s==="off"&&(this._busy||!i)}
        @click=${this._onSpeak}
      >
        <ha-icon icon=${o}></ha-icon>
      </button>
    </div>`}_settingsSheet(){let e=this._settings,s=(i,o,r,c=!1)=>v`<button
        class="choice ${e[i]===o?"on":""}"
        role="radio"
        aria-checked=${e[i]===o?"true":"false"}
        ?disabled=${c}
        @click=${()=>this._set(i,o)}
      >
        ${r}
      </button>`;return v`<div class="scrim" @click=${()=>this._settingsOpen=!1}></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div class="sheet-head">
          <div id="settings-title" class="sheet-title">Settings on this device</div>
          <button class="icon" aria-label="Close" title="Close" @click=${()=>this._settingsOpen=!1}>
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </div>
        <div class="setting">
          <div class="label">Appearance</div>
          <div class="choices" role="radiogroup" aria-label="Appearance">
            ${s("theme","auto","Auto")} ${s("theme","light","Light")}
            ${s("theme","dark","Dark")}
          </div>
        </div>
        <div class="setting">
          <div class="label">Start in</div>
          <div class="choices" role="radiogroup" aria-label="Start in">
            ${s("start","text","Text")} ${s("start","speak","Speak")}
          </div>
          <div class="note">
            ${e.start==="speak"?v`A wake word comes in a later version. Until then the page opens in text mode: tap the
                  microphone to start talking (it listens again after every answer, until you're quiet or say
                  "bye bye").`:v`Opens quietly: nothing is said out loud, and the microphone stays off until you tap it.`}
          </div>
        </div>
        <div class="setting">
          <label class="label" for="greeting">Greeting</label>
          <textarea
            id="greeting"
            rows="3"
            maxlength=${Ne}
            placeholder=${this._defaultGreeting}
            .value=${e.greeting}
            @input=${i=>this._set("greeting",i.target.value)}
          ></textarea>
          <div class="note">Shown before a conversation starts; the first line large. Empty: the one above.</div>
        </div>
        <label class="setting toggle">
          <div>
            <div class="label">Conversation history</div>
            <div class="note">Your recent conversations, kept in Home Assistant, to pick up again.</div>
          </div>
          ${this._switch("history")}
        </label>
        <label class="setting toggle">
          <div>
            <div class="label">Continue the last conversation</div>
            <div class="note">When the page opens. Off: a new conversation each time.</div>
          </div>
          ${this._switch("resume")}
        </label>
        <label class="setting toggle sub ${e.resume?"":"off"}">
          <div>
            <div class="label">From any device</div>
            <div class="note">
              ${e.history?"Your most recent conversation, wherever it was. Off: the last one on this device.":"Needs the conversation history."}
            </div>
          </div>
          ${this._switch("resumeAnyDevice",!e.resume||!e.history)}
        </label>
        <label class="setting toggle">
          <div>
            <div class="label">Keep the screen on</div>
            <div class="note">
              ${G.supported?"While this page is open, for a tablet on the wall.":"This browser can't keep the screen on."}
            </div>
          </div>
          <input
            type="checkbox"
            role="switch"
            .checked=${e.keepAwake}
            ?disabled=${!G.supported}
            @change=${i=>this._set("keepAwake",i.target.checked)}
          />
        </label>
        ${P()?m:v`<label class="setting toggle">
              <div>
                <div class="label">Notifications in this browser</div>
                <div class="note">
                  ${V()?this._pushError||"When Kattio has something for you and you aren't talking to it here: a finished task, a reminder, a message. Also with Home Assistant closed.":"This browser can't show notifications from Kattio."}
                </div>
              </div>
              <input
                type="checkbox"
                role="switch"
                .checked=${!!this._pushOn}
                ?disabled=${!V()||this._pushOn===null}
                @change=${i=>this._togglePush(i.target.checked)}
              />
            </label>`}
        <div class="sheet-foot">Kept on this device only, in this browser.</div>
      </div>`}async _togglePush(e){this._pushError="",this._pushOn=null;try{await pe(this.hass,e),this._pushOn=e}catch(s){this._pushError=s?.message||"Notifications could not be turned on.",this._pushOn=await fe(this.hass).catch(()=>!1)}}_switch(e,s=!1){return v`<input
      type="checkbox"
      role="switch"
      .checked=${this._settings[e]&&!s}
      ?disabled=${s}
      @change=${i=>this._set(e,i.target.checked)}
    />`}_bannerBar(){let e=this._banner;return v`<div class="readonly banner">
      <ha-icon icon="mdi:cat"></ha-icon>
      <div class="readonly-text">${e.text}</div>
      ${e.conversation_id?v`<button class="pill" @click=${()=>this._openById(e.conversation_id)}>Open</button>`:m}
      <button class="icon" title="Close" aria-label="Close" @click=${()=>this._banner=null}>
        <ha-icon icon="mdi:close"></ha-icon>
      </button>
    </div>`}async _openById(e){this._banner=null,await this._openConversation({id:e})}_readOnlyBar(){return v`<div class="readonly">
      <ha-icon icon="mdi:eye-outline"></ha-icon>
      <div class="readonly-text">${this._readOnly.name||"Someone else"}'s conversation, read only</div>
      <button class="pill" @click=${this._leaveReadOnly}>Back to mine</button>
    </div>`}_historySheet(){let e=!!this.hass?.user?.is_admin,s=this._history;return v`<div class="scrim" @click=${()=>this._historyOpen=!1}></div>
      <div class="sheet history" role="dialog" aria-modal="true" aria-labelledby="history-title">
        <div class="sheet-head">
          <div id="history-title" class="sheet-title">Conversations</div>
          <button class="icon" aria-label="Close" title="Close" @click=${()=>this._historyOpen=!1}>
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </div>
        ${e?v`<div class="choices" role="radiogroup" aria-label="Whose">
              <button
                class="choice ${this._historyEveryone?"":"on"}"
                role="radio"
                aria-checked=${this._historyEveryone?"false":"true"}
                @click=${()=>this._loadHistory(!1)}
              >
                Mine
              </button>
              <button
                class="choice ${this._historyEveryone?"on":""}"
                role="radio"
                aria-checked=${this._historyEveryone?"true":"false"}
                @click=${()=>this._loadHistory(!0)}
              >
                Everyone
              </button>
            </div>`:m}
        <div class="convs">
          ${this._historyError?v`<div class="conv-empty">${this._historyError}</div>`:s===null?v`<div class="conv-empty">Loading…</div>`:s.length===0?v`<div class="conv-empty">No conversations yet.</div>`:s.map(i=>this._conversationRow(i))}
        </div>
        <div class="sheet-foot">The 20 most recent are kept for each person.</div>
      </div>`}_conversationRow(e){let s=e.id===this._conversationId&&!this._readOnly,i=this._confirmDelete===e.id;return v`<div class="conv ${s?"current":""}">
      <button class="conv-open" @click=${()=>this._openConversation(e)}>
        <div class="conv-title">${e.title||"Untitled"}</div>
        <div class="conv-meta">
          ${e.mine?m:v`<span class="conv-who">${e.user_name||"Someone"}</span> · `}${It(e.updated)}
          · ${Math.ceil(e.count/2)} ${e.count>2?"questions":"question"}${s?" \xB7 open now":""}
        </div>
      </button>
      ${i?v`<button class="pill danger" @click=${()=>this._delete(e)}>Delete</button>`:v`<button
            class="icon small"
            title="Delete"
            aria-label="Delete ${e.title}"
            @click=${()=>this._confirmDelete=e.id}
          >
            <ha-icon icon="mdi:delete-outline"></ha-icon>
          </button>`}
    </div>`}async _loadHistory(e){this._historyEveryone=e,this._history=null,this._historyError="",this._confirmDelete=null;try{this._history=await Pt(this.hass,e)}catch(s){this._historyError=s?.code==="unknown_command"?"The history needs a newer version of the Kattio integration.":s?.message||"The conversations could not be loaded."}}async _openConversation(e){if(this._busy)return;this._confirmDelete=null;let s;try{s=await me(this.hass,e.id)}catch(i){this._historyError=i?.message||"The conversation could not be opened.";return}if(!s){this._historyError="That conversation is gone.";return}if(this._historyOpen=!1,!s.mine){this._readOnly||(this._ownAside={messages:this._messages,conversationId:this._conversationId}),this._readOnly={name:s.user_name},this._show({conversationId:null,messages:s.messages});return}this._readOnly=null,this._ownAside=void 0,this._show({conversationId:s.id,messages:s.messages}),this._save(!1)}async _delete(e){this._confirmDelete=null;try{await Ot(this.hass,e.id)}catch(s){this._historyError=s?.message||"The conversation could not be deleted.";return}this._history=(this._history??[]).filter(s=>s.id!==e.id),e.id===this._conversationId&&!this._readOnly&&this._newConversation()}_set(e,s){this._settings={...this._settings,[e]:s},At(this._settings)}_onKey(e){e.key==="Enter"&&!e.isComposing&&(e.preventDefault(),this._send())}async _send(){let e=this._draft.trim();if(!e||this._busy||!this.hass)return;this._draft="",this._busy=!0;let s={id:C++,role:"assistant",text:"",pending:!0};this._smooth=!0,this._follow=!0,this._behind=!1,this._messages=[...this._messages,{id:C++,role:"user",text:e},s],this._face?.setState("thinking");let i=()=>this._messages=[...this._messages];await yt(this.hass,e,{pipeline:this._config.pipeline,conversationId:this._ensureConversationId()},{onText:(o,r)=>{s.text+=(r&&s.text?`

`:"")+o,this._face?.setState("speaking"),o&&this._face?.setLevel(.45+Math.random()*.4),i()},onDone:({speech:o,conversationId:r})=>{s.text.trim()||(s.text=o),s.pending=!1,this._conversationId=r??this._conversationId,this._face?.setState("idle"),i()},onError:o=>{s.pending=!1,s.text||(this._messages=this._messages.filter(r=>r!==s)),this._messages=[...this._messages,{id:C++,role:"error",text:o}],this._face?.setState("error")}}),this._busy=!1,this._save()}_startTalk(){if(this._busy||!this.hass||this._talk)return;this._busy=!0,this._voicePhase="starting",this._smooth=!0,this._follow=!0,this._behind=!1;let e,s,i=!1,o=()=>this._messages=[...this._messages],r=()=>(s||(s={id:C++,role:"assistant",text:"",pending:!0},this._messages=[...this._messages,s]),s),c=()=>{this._messages=this._messages.filter(l=>!l.pending||l.text).map(l=>l.pending?{...l,pending:!1}:l)};this._talk=Dt(this.hass,{pipeline:this._config.pipeline,conversationId:()=>this._ensureConversationId(),turnDetection:!!this._config.turn_detection},{onState:l=>{this._voicePhase=l,l!=="starting"?this._face?.setState(l):this._face?.setState("listening")},onTurn:()=>{c(),e={id:C++,role:"user",text:"",pending:!0},s=void 0,this._messages=[...this._messages,e]},onHeard:l=>{e&&(l?(e.text=l,e.pending=!1,r(),o()):this._messages=this._messages.filter(u=>u!==e))},onText:(l,u)=>{let h=r();h.text+=(u&&h.text?`

`:"")+l,o()},onDone:({speech:l,conversationId:u})=>{let h=r();h.text.trim()||(h.text=l),h.pending=!1,h.text.trim()||(this._messages=this._messages.filter(d=>d!==h)),this._conversationId=u??this._conversationId,o(),this._save()},onError:l=>{i=!0,c(),this._messages=[...this._messages,{id:C++,role:"error",text:l}],this._face?.setState("error")},onInterrupted:()=>{s&&(s.text=s.text.trimEnd()+" \u2026",s.pending=!1,o())},onLevel:l=>this._face?.setLevel(l),onEnd:l=>{let u=!!e?.text&&!!s?.pending;c(),l==="stopped"&&u?this._messages=[...this._messages,{id:C++,role:"note",text:"Stopped."}]:l==="elsewhere"&&(this._messages=[...this._messages,{id:C++,role:"note",text:"Continued on another device."}]),i||this._face?.setState("idle"),this._talk=void 0,this._voicePhase="off",this._busy=!1,this._save()}})}_ensureConversationId(){return this._conversationId??=Lt(),this._conversationId}_newConversation(){this._readOnly=null,this._ownAside=void 0,this._messages=[],this._follow=!0,this._behind=!1,this._conversationId=null,this._face?.setState("idle"),this._save()}get _log(){return this.renderRoot?.querySelector(".messages")??null}_scrollToEnd(e){let s=this._log;s&&(s.scrollHeight-s.scrollTop-s.clientHeight<1||(this._autoScroll=!0,s.scrollTo({top:s.scrollHeight,behavior:e?"smooth":"auto"})))}_readBack(){this._autoScroll=!1,this._follow=!1}_save(e=!0){if(this._readOnly)return;let s=this.hass?.user?.id??"",i=this._messages.filter(r=>!r.pending).slice(-xs).map(({role:r,text:c})=>({role:r,text:c})),o={conversationId:this._conversationId,messages:i};try{sessionStorage.setItem(Nt,JSON.stringify({userId:s,...o}))}catch{}s&&(Ct(s,o),e&&this._settings.history&&this._conversationId&&i.length&&Mt(this.hass,this._conversationId,i).catch(r=>console.warn("Kattio: the conversation was not kept in Home Assistant",r)))}async _start(){let e=this.hass.user.id,s=new URLSearchParams(window.location.search),i=s.get("conversation");if(i){s.delete("conversation");let c=s.toString();window.history.replaceState(window.history.state,"",window.location.pathname+(c?`?${c}`:""));try{let l=await me(this.hass,i);if(l?.mine){this._show({conversationId:l.id,messages:l.messages}),this._save(!1);return}if(!l){this._show({conversationId:i,messages:[{role:"note",text:"Continuing a conversation."}]});return}}catch(l){console.warn("Kattio: the conversation from the link could not be opened",l)}}try{let c=JSON.parse(sessionStorage.getItem(Nt)||"null");if(c&&c.userId===e&&Array.isArray(c.messages)){this._show(c);return}}catch{}let o=this._settings;if(!o.resume)return;if(o.resumeAnyDevice&&o.history)try{let c=await me(this.hass);c?.mine&&!this._messages.length&&(this._show({conversationId:c.id,messages:c.messages}),this._save(!1));return}catch(c){console.warn("Kattio: the most recent conversation could not be loaded; this device's last instead",c)}let r=Tt(e);r&&!this._messages.length&&this._show(r)}_show(e){this._messages=e.messages.filter(s=>s&&typeof s.text=="string"&&["user","assistant","note","error"].includes(s.role)).map(s=>({id:C++,role:s.role,text:s.text})),this._conversationId=e.conversationId??null,this._follow=!0,this._behind=!1,this._face?.setState("idle")}};ne.properties={hass:{attribute:!1},narrow:{type:Boolean},panel:{attribute:!1},_messages:{state:!0},_busy:{state:!0},_draft:{state:!0},_settings:{state:!0},_settingsOpen:{state:!0},_behind:{state:!0},_historyOpen:{state:!0},_history:{state:!0},_historyEveryone:{state:!0},_historyError:{state:!0},_confirmDelete:{state:!0},_readOnly:{state:!0},_voicePhase:{state:!0},_banner:{state:!0},_pushOn:{state:!0},_pushError:{state:!0},_wide:{type:Boolean,reflect:!0,attribute:"wide"},_dark:{type:Boolean,reflect:!0,attribute:"dark"}},ne.styles=we`
    :host {
      /* light */
      --k-bg: #f6f6f8;
      --k-surface: #ffffff;
      --k-bubble: #ececf1;
      --k-text: #1d1d22;
      --k-muted: #6b6b76;
      --k-line: rgba(0, 0, 0, 0.08);
      --k-accent: var(--primary-color, #03a9f4);
      --k-on-accent: #ffffff;
      --k-error: var(--error-color, #db4437);
      --k-shadow: 0 1px 2px rgba(0, 0, 0, 0.06), 0 4px 16px rgba(0, 0, 0, 0.06);

      position: relative;
      display: flex;
      flex-direction: column;
      height: 100vh; /* until the page has measured its space */
      overflow: hidden;
      background: var(--k-bg);
      color: var(--k-text);
      font-family: var(--ha-font-family-body, Roboto, system-ui, sans-serif);
      -webkit-font-smoothing: antialiased;
    }
    :host([dark]) {
      --k-bg: #111114;
      --k-surface: #1c1c21;
      --k-bubble: #24242a;
      --k-text: #ececf1;
      --k-muted: #9a9aa6;
      --k-line: rgba(255, 255, 255, 0.08);
      --k-shadow: 0 1px 2px rgba(0, 0, 0, 0.3), 0 4px 16px rgba(0, 0, 0, 0.25);
      color-scheme: dark;
    }

    /* ---- top bar ---- */
    .toolbar {
      flex: none;
      display: flex;
      align-items: center;
      gap: 2px;
      height: 56px;
      padding: 0 6px 0 2px;
    }
    .title {
      flex: 1;
      margin-left: 6px;
      font-size: 20px;
      font-weight: 500;
      letter-spacing: 0.01em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* ---- layout ---- */
    .body {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
    :host([wide]) .body {
      flex-direction: row;
    }
    .face {
      position: relative;
      flex: 0 0 33%;
      min-height: 120px;
      /* the mood's colour as a soft glow behind the face; the page's own background around it */
      background: radial-gradient(
        closest-side,
        color-mix(in srgb, var(--face-glow, transparent) 50%, transparent),
        transparent
      );
      transition: background 0.4s;
    }
    :host([dark]) .face {
      background: radial-gradient(
        closest-side,
        color-mix(in srgb, var(--face-glow, transparent) 30%, transparent),
        transparent
      );
    }
    :host([wide]) .face {
      flex: 0 0 42%;
      min-height: 0;
    }
    .face-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
    .face .face-icon {
      --mdc-icon-size: min(40vw, 22vh, 200px);
      color: var(--k-accent);
    }
    .face:has(.face-icon) {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .face .face-status {
      min-height: 1.3em;
      color: var(--k-muted);
    }
    .talk {
      flex: 1;
      min-height: 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    :host([wide]) .talk {
      padding-top: 8px;
    }

    /* ---- conversation ---- */
    .log {
      position: relative;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
    .messages {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      /* the newest messages sit just above the input; older ones fade out under the face */
      mask-image: linear-gradient(to bottom, transparent 0, #000 18px);
      -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 18px);
    }
    .column {
      box-sizing: border-box;
      min-height: 100%;
      max-width: 760px;
      margin: 0 auto;
      padding: 16px 16px 8px;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      gap: 6px;
    }
    .empty {
      margin: auto;
      text-align: center;
      color: var(--k-muted);
      line-height: 1.5;
    }
    .empty-title {
      color: var(--k-text);
      font-size: 18px;
      font-weight: 500;
      margin-bottom: 2px;
    }
    .empty-text {
      white-space: pre-line;
    }
    .jump {
      position: absolute;
      left: 50%;
      bottom: 8px;
      z-index: 1;
      width: 40px;
      height: 40px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      border: 1px solid var(--k-line);
      border-radius: 50%;
      background: var(--k-surface);
      color: var(--k-accent);
      box-shadow: var(--k-shadow);
      cursor: pointer;
      --mdc-icon-size: 22px;
      transform: translateX(-50%);
      animation: jump-in 0.2s ease-out;
      -webkit-tap-highlight-color: transparent;
    }
    .jump:active {
      transform: translateX(-50%) scale(0.94);
    }
    @keyframes jump-in {
      from {
        opacity: 0;
        transform: translate(-50%, 8px);
      }
    }
    .msg {
      max-width: min(82%, 600px);
      padding: 9px 14px;
      border-radius: 20px;
      font-size: 16px;
      line-height: 1.45;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      animation: appear 0.22s ease-out both;
    }
    .msg.user {
      align-self: flex-end;
      margin-top: 6px;
      background: var(--k-accent);
      color: var(--k-on-accent);
      border-bottom-right-radius: 6px;
    }
    .msg.assistant {
      align-self: flex-start;
      background: var(--k-bubble);
      border-bottom-left-radius: 6px;
    }
    .msg.note {
      align-self: center;
      padding: 2px 12px;
      font-size: 14px;
      color: var(--k-muted);
    }
    .msg.error {
      align-self: center;
      padding: 4px 12px;
      font-size: 14px;
      color: var(--k-error);
      background: color-mix(in srgb, var(--k-error) 12%, transparent);
    }
    @keyframes appear {
      from {
        opacity: 0;
        transform: translateY(6px);
      }
    }
    .dots {
      display: inline-flex;
      gap: 4px;
      padding: 6px 0;
    }
    .dots i {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
      opacity: 0.3;
      animation: dot 1.2s infinite ease-in-out;
    }
    .dots i:nth-child(2) {
      animation-delay: 0.15s;
    }
    .dots i:nth-child(3) {
      animation-delay: 0.3s;
    }
    @keyframes dot {
      30% {
        opacity: 0.9;
        transform: translateY(-2px);
      }
    }

    /* ---- input ---- */
    .composer {
      flex: none;
      box-sizing: border-box;
      width: 100%;
      max-width: 792px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px calc(12px + env(safe-area-inset-bottom, 0px));
    }
    .field {
      flex: 1;
      min-width: 0;
      display: flex;
      align-items: center;
      height: 48px;
      padding: 0 4px;
      border-radius: 24px;
      background: var(--k-surface);
      box-shadow: var(--k-shadow);
      border: 1px solid var(--k-line);
      transition: border-color 0.15s;
    }
    .field:focus-within {
      border-color: color-mix(in srgb, var(--k-accent) 60%, transparent);
    }
    input[type="text"] {
      flex: 1;
      min-width: 0;
      height: 100%;
      border: none;
      outline: none;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 16px; /* 16px or more: phones don't zoom in on focus */
      padding: 0 4px;
    }
    input[type="text"]::placeholder {
      color: var(--k-muted);
    }

    /* ---- buttons ---- */
    button.icon {
      flex: none;
      width: 44px;
      height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: none;
      color: inherit;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition: background 0.15s, color 0.15s, opacity 0.15s, transform 0.1s;
    }
    button.icon.small {
      width: 40px;
      height: 40px;
      color: var(--k-muted);
    }
    button.icon:hover:not([disabled]) {
      background: color-mix(in srgb, currentColor 10%, transparent);
    }
    button.icon:active:not([disabled]) {
      transform: scale(0.94);
    }
    button.icon[disabled] {
      opacity: 0.35;
      cursor: default;
    }
    button.icon.send:not([disabled]) {
      color: var(--k-accent);
    }
    button.icon.speak {
      position: relative;
      width: 48px;
      height: 48px;
      background: var(--k-surface);
      box-shadow: var(--k-shadow);
      border: 1px solid var(--k-line);
    }
    button.icon.speak:not(.off) {
      background: var(--k-accent);
      color: var(--k-on-accent);
      border-color: transparent;
    }
    button.icon.speak:not(.off):hover {
      background: color-mix(in srgb, var(--k-accent) 88%, #000);
    }
    /* listening: a ring breathes out from the button */
    button.icon.speak.listening::after {
      content: "";
      position: absolute;
      inset: -1px;
      border-radius: 50%;
      border: 2px solid var(--k-accent);
      animation: ring 1.4s ease-out infinite;
      pointer-events: none;
    }
    @keyframes ring {
      from {
        transform: scale(1);
        opacity: 0.7;
      }
      to {
        transform: scale(1.5);
        opacity: 0;
      }
    }
    button:focus-visible {
      outline: 2px solid var(--k-accent);
      outline-offset: 2px;
    }
    /* the input's pill shows the focus */
    input[type="text"]:focus-visible {
      outline: none;
    }

    /* ---- settings ---- */
    .scrim {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.35);
      animation: fade 0.18s ease-out;
      z-index: 1;
    }
    .sheet {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 2;
      box-sizing: border-box;
      max-height: 85%;
      overflow-y: auto;
      padding: 8px 20px calc(20px + env(safe-area-inset-bottom, 0px));
      background: var(--k-surface);
      border-radius: 20px 20px 0 0;
      box-shadow: 0 -8px 32px rgba(0, 0, 0, 0.2);
      animation: rise 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    :host([wide]) .sheet {
      left: 50%;
      right: auto;
      bottom: auto;
      top: 50%;
      width: min(440px, 90%);
      transform: translate(-50%, -50%);
      border-radius: 20px;
      animation: pop 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .sheet-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: 0 -10px 4px 0;
    }
    .sheet-title {
      font-size: 18px;
      font-weight: 500;
    }
    .setting {
      display: block;
      padding: 14px 0;
      border-top: 1px solid var(--k-line);
    }
    .setting.toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      cursor: pointer;
    }
    .label {
      font-weight: 500;
      margin-bottom: 8px;
    }
    .toggle .label {
      margin-bottom: 2px;
    }
    .note {
      margin-top: 8px;
      font-size: 14px;
      line-height: 1.4;
      color: var(--k-muted);
    }
    .toggle .note {
      margin-top: 0;
    }
    label.label {
      display: block;
    }
    textarea {
      box-sizing: border-box;
      display: block;
      width: 100%;
      min-height: 64px;
      resize: vertical;
      padding: 10px 12px;
      border: 1px solid var(--k-line);
      border-radius: 12px;
      background: var(--k-bg);
      color: inherit;
      font: inherit;
      font-size: 16px;
      line-height: 1.4;
      outline: none;
    }
    textarea:focus {
      border-color: color-mix(in srgb, var(--k-accent) 60%, transparent);
    }
    textarea::placeholder {
      color: var(--k-muted);
    }
    .choices {
      display: flex;
      padding: 3px;
      gap: 3px;
      border-radius: 12px;
      background: var(--k-bubble);
    }
    .choice {
      flex: 1;
      min-height: 38px;
      padding: 0 8px;
      border: none;
      border-radius: 9px;
      background: none;
      color: var(--k-muted);
      font: inherit;
      font-size: 14px;
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
    }
    .choice.on {
      background: var(--k-surface);
      color: var(--k-text);
      font-weight: 500;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
    }
    input[type="checkbox"][role="switch"] {
      appearance: none;
      -webkit-appearance: none;
      flex: none;
      position: relative;
      width: 44px;
      height: 26px;
      margin: 0;
      border-radius: 13px;
      background: color-mix(in srgb, var(--k-muted) 45%, transparent);
      cursor: pointer;
      transition: background 0.18s;
    }
    input[type="checkbox"][role="switch"]::after {
      content: "";
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
      transition: transform 0.18s;
    }
    input[type="checkbox"][role="switch"]:checked {
      background: var(--k-accent);
    }
    input[type="checkbox"][role="switch"]:checked::after {
      transform: translateX(18px);
    }
    input[type="checkbox"][role="switch"]:disabled {
      opacity: 0.4;
    }
    .setting.sub {
      padding-left: 16px;
    }
    .setting.sub.off .label,
    .setting.sub.off .note {
      opacity: 0.5;
    }
    .setting.sub {
      border-top: none;
      padding-top: 0;
    }

    /* ---- conversations ---- */
    .sheet.history {
      display: flex;
      flex-direction: column;
    }
    :host([wide]) .sheet.history {
      width: min(520px, 90%);
      max-height: 80%;
    }
    .sheet.history .choices {
      flex: none;
      margin-bottom: 8px;
    }
    .convs {
      flex: 1;
      min-height: 120px;
      overflow-y: auto;
      margin: 0 -8px;
    }
    .conv {
      display: flex;
      align-items: center;
      gap: 4px;
      border-radius: 12px;
      padding-right: 4px;
    }
    .conv.current {
      background: color-mix(in srgb, var(--k-accent) 12%, transparent);
    }
    .conv-open {
      flex: 1;
      min-width: 0;
      padding: 10px 8px;
      border: none;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
      border-radius: 12px;
      -webkit-tap-highlight-color: transparent;
    }
    .conv-open:hover {
      background: color-mix(in srgb, currentColor 6%, transparent);
    }
    .conv-title {
      font-size: 15px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .conv-meta {
      margin-top: 2px;
      font-size: 13px;
      color: var(--k-muted);
    }
    .conv-who {
      color: var(--k-text);
      font-weight: 500;
    }
    .conv-empty {
      padding: 24px 8px;
      text-align: center;
      color: var(--k-muted);
    }
    .pill {
      flex: none;
      height: 34px;
      padding: 0 14px;
      border: 1px solid var(--k-line);
      border-radius: 17px;
      background: var(--k-surface);
      color: var(--k-accent);
      font: inherit;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
    }
    .pill.danger {
      border-color: transparent;
      background: var(--k-error);
      color: #fff;
    }
    .readonly {
      flex: none;
      box-sizing: border-box;
      width: 100%;
      max-width: 792px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 16px calc(14px + env(safe-area-inset-bottom, 0px));
      color: var(--k-muted);
      font-size: 14px;
      --mdc-icon-size: 20px;
    }
    .readonly.banner {
      padding-bottom: 4px;
      color: inherit;
    }
    .readonly.banner .readonly-text {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .readonly-text {
      flex: 1;
      min-width: 0;
    }
    .sheet-foot {
      padding-top: 12px;
      border-top: 1px solid var(--k-line);
      font-size: 13px;
      color: var(--k-muted);
    }
    @keyframes fade {
      from {
        opacity: 0;
      }
    }
    @keyframes rise {
      from {
        transform: translateY(100%);
      }
    }
    @keyframes pop {
      from {
        opacity: 0;
        transform: translate(-50%, -46%);
      }
    }

    .denied {
      margin: auto;
      padding: 16px;
      text-align: center;
      color: var(--k-muted);
    }
    @media (prefers-reduced-motion: reduce) {
      .msg,
      .sheet,
      .scrim,
      .jump,
      button.icon.speak.listening::after {
        animation: none;
      }
    }
  `;customElements.get("kattio-panel")||customElements.define("kattio-panel",ne);
