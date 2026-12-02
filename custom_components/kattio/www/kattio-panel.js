var de=globalThis,he=de.ShadowRoot&&(de.ShadyCSS===void 0||de.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,we=Symbol(),Ze=new WeakMap,X=class{constructor(e,t,i){if(this._$cssResult$=!0,i!==we)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(he&&e===void 0){let i=t!==void 0&&t.length===1;i&&(e=Ze.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),i&&Ze.set(t,e))}return e}toString(){return this.cssText}},Qe=n=>new X(typeof n=="string"?n:n+"",void 0,we),xe=(n,...e)=>{let t=n.length===1?n[0]:e.reduce((i,s,o)=>i+(r=>{if(r._$cssResult$===!0)return r.cssText;if(typeof r=="number")return r;throw Error("Value passed to 'css' function must be a 'css' function result: "+r+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+n[o+1],n[0]);return new X(t,n,we)},et=(n,e)=>{if(he)n.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let i=document.createElement("style"),s=de.litNonce;s!==void 0&&i.setAttribute("nonce",s),i.textContent=t.cssText,n.appendChild(i)}},ke=he?n=>n:n=>n instanceof CSSStyleSheet?(e=>{let t="";for(let i of e.cssRules)t+=i.cssText;return Qe(t)})(n):n;var{is:qt,defineProperty:Bt,getOwnPropertyDescriptor:jt,getOwnPropertyNames:Vt,getOwnPropertySymbols:Gt,getPrototypeOf:Yt}=Object,ue=globalThis,tt=ue.trustedTypes,Jt=tt?tt.emptyScript:"",Xt=ue.reactiveElementPolyfillSupport,Z=(n,e)=>n,$e={toAttribute(n,e){switch(e){case Boolean:n=n?Jt:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,e){let t=n;switch(e){case Boolean:t=n!==null;break;case Number:t=n===null?null:Number(n);break;case Object:case Array:try{t=JSON.parse(n)}catch{t=null}}return t}},st=(n,e)=>!qt(n,e),it={attribute:!0,type:String,converter:$e,reflect:!1,useDefault:!1,hasChanged:st};Symbol.metadata??=Symbol("metadata"),ue.litPropertyMetadata??=new WeakMap;var R=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=it){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let i=Symbol(),s=this.getPropertyDescriptor(e,i,t);s!==void 0&&Bt(this.prototype,e,s)}}static getPropertyDescriptor(e,t,i){let{get:s,set:o}=jt(this.prototype,e)??{get(){return this[t]},set(r){this[t]=r}};return{get:s,set(r){let c=s?.call(this);o?.call(this,r),this.requestUpdate(e,c,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??it}static _$Ei(){if(this.hasOwnProperty(Z("elementProperties")))return;let e=Yt(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(Z("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Z("properties"))){let t=this.properties,i=[...Vt(t),...Gt(t)];for(let s of i)this.createProperty(s,t[s])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[i,s]of t)this.elementProperties.set(i,s)}this._$Eh=new Map;for(let[t,i]of this.elementProperties){let s=this._$Eu(t,i);s!==void 0&&this._$Eh.set(s,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let i=new Set(e.flat(1/0).reverse());for(let s of i)t.unshift(ke(s))}else e!==void 0&&t.push(ke(e));return t}static _$Eu(e,t){let i=t.attribute;return i===!1?void 0:typeof i=="string"?i:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let i of t.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return et(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,i){this._$AK(e,i)}_$ET(e,t){let i=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,i);if(s!==void 0&&i.reflect===!0){let o=(i.converter?.toAttribute!==void 0?i.converter:$e).toAttribute(t,i.type);this._$Em=e,o==null?this.removeAttribute(s):this.setAttribute(s,o),this._$Em=null}}_$AK(e,t){let i=this.constructor,s=i._$Eh.get(e);if(s!==void 0&&this._$Em!==s){let o=i.getPropertyOptions(s),r=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:$e;this._$Em=s;let c=r.fromAttribute(t,o.type);this[s]=c??this._$Ej?.get(s)??c,this._$Em=null}}requestUpdate(e,t,i,s=!1,o){if(e!==void 0){let r=this.constructor;if(s===!1&&(o=this[e]),i??=r.getPropertyOptions(e),!((i.hasChanged??st)(o,t)||i.useDefault&&i.reflect&&o===this._$Ej?.get(e)&&!this.hasAttribute(r._$Eu(e,i))))return;this.C(e,t,i)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:i,reflect:s,wrapped:o},r){i&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,r??t??this[e]),o!==!0||r!==void 0)||(this._$AL.has(e)||(this.hasUpdated||i||(t=void 0),this._$AL.set(e,t)),s===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,o]of this._$Ep)this[s]=o;this._$Ep=void 0}let i=this.constructor.elementProperties;if(i.size>0)for(let[s,o]of i){let{wrapped:r}=o,c=this[s];r!==!0||this._$AL.has(s)||c===void 0||this.C(s,void 0,o,c)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(i=>i.hostUpdate?.()),this.update(t)):this._$EM()}catch(i){throw e=!1,this._$EM(),i}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};R.elementStyles=[],R.shadowRootOptions={mode:"open"},R[Z("elementProperties")]=new Map,R[Z("finalized")]=new Map,Xt?.({ReactiveElement:R}),(ue.reactiveElementVersions??=[]).push("2.1.2");var Pe=globalThis,nt=n=>n,pe=Pe.trustedTypes,ot=pe?pe.createPolicy("lit-html",{createHTML:n=>n}):void 0,ht="$lit$",U=`lit$${Math.random().toFixed(9).slice(2)}$`,ut="?"+U,Zt=`<${ut}>`,F=document,ee=()=>F.createComment(""),te=n=>n===null||typeof n!="object"&&typeof n!="function",Le=Array.isArray,Qt=n=>Le(n)||typeof n?.[Symbol.iterator]=="function",Se=`[ 	
\f\r]`,Q=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,rt=/-->/g,at=/>/g,N=RegExp(`>|${Se}(?:([^\\s"'>=/]+)(${Se}*=${Se}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),lt=/'/g,ct=/"/g,pt=/^(?:script|style|textarea|title)$/i,Ie=n=>(e,...t)=>({_$litType$:n,strings:e,values:t}),v=Ie(1),Ci=Ie(2),Pi=Ie(3),W=Symbol.for("lit-noChange"),g=Symbol.for("lit-nothing"),dt=new WeakMap,z=F.createTreeWalker(F,129);function gt(n,e){if(!Le(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return ot!==void 0?ot.createHTML(e):e}var ei=(n,e)=>{let t=n.length-1,i=[],s,o=e===2?"<svg>":e===3?"<math>":"",r=Q;for(let c=0;c<t;c++){let l=n[c],h,d,u=-1,b=0;for(;b<l.length&&(r.lastIndex=b,d=r.exec(l),d!==null);)b=r.lastIndex,r===Q?d[1]==="!--"?r=rt:d[1]!==void 0?r=at:d[2]!==void 0?(pt.test(d[2])&&(s=RegExp("</"+d[2],"g")),r=N):d[3]!==void 0&&(r=N):r===N?d[0]===">"?(r=s??Q,u=-1):d[1]===void 0?u=-2:(u=r.lastIndex-d[2].length,h=d[1],r=d[3]===void 0?N:d[3]==='"'?ct:lt):r===ct||r===lt?r=N:r===rt||r===at?r=Q:(r=N,s=void 0);let f=r===N&&n[c+1].startsWith("/>")?" ":"";o+=r===Q?l+Zt:u>=0?(i.push(h),l.slice(0,u)+ht+l.slice(u)+U+f):l+U+(u===-2?c:f)}return[gt(n,o+(n[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),i]},ie=class n{constructor({strings:e,_$litType$:t},i){let s;this.parts=[];let o=0,r=0,c=e.length-1,l=this.parts,[h,d]=ei(e,t);if(this.el=n.createElement(h,i),z.currentNode=this.el.content,t===2||t===3){let u=this.el.content.firstChild;u.replaceWith(...u.childNodes)}for(;(s=z.nextNode())!==null&&l.length<c;){if(s.nodeType===1){if(s.hasAttributes())for(let u of s.getAttributeNames())if(u.endsWith(ht)){let b=d[r++],f=s.getAttribute(u).split(U),S=/([.?@])?(.*)/.exec(b);l.push({type:1,index:o,name:S[2],strings:f,ctor:S[1]==="."?Ee:S[1]==="?"?Te:S[1]==="@"?Me:j}),s.removeAttribute(u)}else u.startsWith(U)&&(l.push({type:6,index:o}),s.removeAttribute(u));if(pt.test(s.tagName)){let u=s.textContent.split(U),b=u.length-1;if(b>0){s.textContent=pe?pe.emptyScript:"";for(let f=0;f<b;f++)s.append(u[f],ee()),z.nextNode(),l.push({type:2,index:++o});s.append(u[b],ee())}}}else if(s.nodeType===8)if(s.data===ut)l.push({type:2,index:o});else{let u=-1;for(;(u=s.data.indexOf(U,u+1))!==-1;)l.push({type:7,index:o}),u+=U.length-1}o++}}static createElement(e,t){let i=F.createElement("template");return i.innerHTML=e,i}};function B(n,e,t=n,i){if(e===W)return e;let s=i!==void 0?t._$Co?.[i]:t._$Cl,o=te(e)?void 0:e._$litDirective$;return s?.constructor!==o&&(s?._$AO?.(!1),o===void 0?s=void 0:(s=new o(n),s._$AT(n,t,i)),i!==void 0?(t._$Co??=[])[i]=s:t._$Cl=s),s!==void 0&&(e=B(n,s._$AS(n,e.values),s,i)),e}var Ae=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:i}=this._$AD,s=(e?.creationScope??F).importNode(t,!0);z.currentNode=s;let o=z.nextNode(),r=0,c=0,l=i[0];for(;l!==void 0;){if(r===l.index){let h;l.type===2?h=new se(o,o.nextSibling,this,e):l.type===1?h=new l.ctor(o,l.name,l.strings,this,e):l.type===6&&(h=new Ce(o,this,e)),this._$AV.push(h),l=i[++c]}r!==l?.index&&(o=z.nextNode(),r++)}return z.currentNode=F,s}p(e){let t=0;for(let i of this._$AV)i!==void 0&&(i.strings!==void 0?(i._$AI(e,i,t),t+=i.strings.length-2):i._$AI(e[t])),t++}},se=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,i,s){this.type=2,this._$AH=g,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=B(this,e,t),te(e)?e===g||e==null||e===""?(this._$AH!==g&&this._$AR(),this._$AH=g):e!==this._$AH&&e!==W&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Qt(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==g&&te(this._$AH)?this._$AA.nextSibling.data=e:this.T(F.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:i}=e,s=typeof i=="number"?this._$AC(e):(i.el===void 0&&(i.el=ie.createElement(gt(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(t);else{let o=new Ae(s,this),r=o.u(this.options);o.p(t),this.T(r),this._$AH=o}}_$AC(e){let t=dt.get(e.strings);return t===void 0&&dt.set(e.strings,t=new ie(e)),t}k(e){Le(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,i,s=0;for(let o of e)s===t.length?t.push(i=new n(this.O(ee()),this.O(ee()),this,this.options)):i=t[s],i._$AI(o),s++;s<t.length&&(this._$AR(i&&i._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let i=nt(e).nextSibling;nt(e).remove(),e=i}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},j=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,i,s,o){this.type=1,this._$AH=g,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=o,i.length>2||i[0]!==""||i[1]!==""?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=g}_$AI(e,t=this,i,s){let o=this.strings,r=!1;if(o===void 0)e=B(this,e,t,0),r=!te(e)||e!==this._$AH&&e!==W,r&&(this._$AH=e);else{let c=e,l,h;for(e=o[0],l=0;l<o.length-1;l++)h=B(this,c[i+l],t,l),h===W&&(h=this._$AH[l]),r||=!te(h)||h!==this._$AH[l],h===g?e=g:e!==g&&(e+=(h??"")+o[l+1]),this._$AH[l]=h}r&&!s&&this.j(e)}j(e){e===g?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Ee=class extends j{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===g?void 0:e}},Te=class extends j{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==g)}},Me=class extends j{constructor(e,t,i,s,o){super(e,t,i,s,o),this.type=5}_$AI(e,t=this){if((e=B(this,e,t,0)??g)===W)return;let i=this._$AH,s=e===g&&i!==g||e.capture!==i.capture||e.once!==i.once||e.passive!==i.passive,o=e!==g&&(i===g||s);s&&this.element.removeEventListener(this.name,this,i),o&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Ce=class{constructor(e,t,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){B(this,e)}};var ti=Pe.litHtmlPolyfillSupport;ti?.(ie,se),(Pe.litHtmlVersions??=[]).push("3.3.3");var ft=(n,e,t)=>{let i=t?.renderBefore??e,s=i._$litPart$;if(s===void 0){let o=t?.renderBefore??null;i._$litPart$=s=new se(e.insertBefore(ee(),o),o,void 0,t??{})}return s._$AI(n),s};var Re=globalThis,D=class extends R{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=ft(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return W}};D._$litElement$=!0,D.finalized=!0,Re.litElementHydrateSupport?.({LitElement:D});var ii=Re.litElementPolyfillSupport;ii?.({LitElement:D});(Re.litElementVersions??=[]).push("4.2.2");var Oe="kattio-app-talk";function A(){return window.kattioApp}var si=2e4,ge=class{constructor(e,t){this.hass=e;this.onMessage=t;this.page=crypto.randomUUID();this.conversationId=null;this.lastActive=0;this.stopped=!1;this.isTalking=!1;this.onVisibility=()=>{let e=document.visibilityState==="visible";this.send({visible:e,active:e})};this.onReconnect=()=>{let e=document.visibilityState==="visible",t={conversation_id:this.conversationId,visible:e,active:e,talking:this.isTalking};this.send(t,()=>window.setTimeout(()=>this.send(t),1e3))}}async start(e,t){this.conversationId=e;let i={type:"kattio/subscribe",page:this.page,conversation_id:e,app:t},s=ni();t&&s&&(i.device=s);try{this.unsubscribe=await this.hass().connection.subscribeMessage(o=>this.onMessage(o),i),this.lastActive=Date.now(),this.stopped&&this.stop()}catch(o){console.info("Kattio: no live messages from Home Assistant",o)}document.addEventListener("visibilitychange",this.onVisibility),this.connection=this.hass().connection,this.connection.addEventListener?.("ready",this.onReconnect)}async stop(){this.stopped=!0,document.removeEventListener("visibilitychange",this.onVisibility),this.connection?.removeEventListener?.("ready",this.onReconnect);let e=this.unsubscribe;this.unsubscribe=void 0,await e?.().catch(()=>{})}showing(e){e!==this.conversationId&&(this.conversationId=e,this.send({conversation_id:e,active:!0}))}used(){Date.now()-this.lastActive<si||this.send({active:!0})}talking(e){e!==this.isTalking&&(this.isTalking=e,this.send({talking:e,active:!0}))}send(e,t){this.unsubscribe&&(e.active&&(this.lastActive=Date.now()),this.hass().callWS({type:"kattio/presence",page:this.page,...e}).catch(()=>t?.()))}};function ni(){try{let n=A()?.device?.(),e=n?JSON.parse(n):null;if(e&&typeof e.manufacturer=="string"&&typeof e.model=="string")return{manufacturer:e.manufacturer,model:e.model}}catch{}return null}var oi="/kattio_static/kattio-sw.js",He="/kattio_static/";function V(){return"serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window&&window.isSecureContext}async function ri(){return await navigator.serviceWorker.getRegistration(He)??navigator.serviceWorker.register(oi,{scope:He})}async function me(n){if(!V()||Notification.permission!=="granted")return!1;let t=await(await navigator.serviceWorker.getRegistration(He))?.pushManager.getSubscription();return t?(await n.callWS({type:"kattio/push/key",endpoint:t.endpoint})).registered:!1}var _t="kattio.push.off",mt="kattio.push.dismissed",ai=7*24*36e5;function vt(n){try{return localStorage.getItem(n)}catch{return null}}function bt(n,e){try{e===null?localStorage.removeItem(n):localStorage.setItem(n,e)}catch{}}function yt(n){let e=()=>{};if(!V()||vt(_t)==="1"||Notification.permission==="denied")return e;if(Notification.permission==="granted")return me(n()).then(o=>o?void 0:fe(n(),!0)).catch(o=>console.info("Kattio: browser notifications not registered",o)),e;let t=Number(vt(mt)||0);if(Date.now()-t<ai)return e;let i=()=>{document.removeEventListener("pointerup",s,!0),document.removeEventListener("keydown",s,!0)},s=()=>{i(),Notification.requestPermission().then(o=>{if(o==="default"&&bt(mt,String(Date.now())),o==="granted")return fe(n(),!0).catch(r=>console.info("Kattio: browser notifications not registered",r))})};return document.addEventListener("pointerup",s,!0),document.addEventListener("keydown",s,!0),i}async function fe(n,e,t=!0){t&&bt(_t,e?null:"1");let i=await ri(),s=await i.pushManager.getSubscription();if(!e){s&&(await n.callWS({type:"kattio/push/unregister",endpoint:s.endpoint}).catch(()=>{}),await s.unsubscribe());return}if(await Notification.requestPermission()!=="granted")throw new Error("Notifications are blocked for this site in the browser's settings.");let{public_key:o}=await n.callWS({type:"kattio/push/key"}),r=li(o),c=s;c&&!ci(c.options.applicationServerKey,r)&&(await c.unsubscribe(),c=null),c??=await i.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:r});let l=c.toJSON();await n.callWS({type:"kattio/push/register",subscription:{endpoint:l.endpoint,keys:l.keys},label:di()})}function li(n){let e=n.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-n.length%4)%4),t=atob(e),i=new Uint8Array(new ArrayBuffer(t.length));for(let s=0;s<t.length;s++)i[s]=t.charCodeAt(s);return i}function ci(n,e){if(!n)return!1;let t=new Uint8Array(n);return t.length===e.length&&t.every((i,s)=>i===e[s])}function di(){let n=navigator.userAgent,e=/Edg\//.test(n)?"Edge":/Firefox\//.test(n)?"Firefox":/Chrome\//.test(n)?"Chrome":/Safari\//.test(n)?"Safari":"Browser",t=/Android/.test(n)?"Android":/iPhone|iPad/.test(n)?"iOS":/Mac OS/.test(n)?"macOS":/Windows/.test(n)?"Windows":/Linux/.test(n)?"Linux":"";return t?`${e} on ${t}`:e}function Ue(n){let e=!1,t=!1;return i=>{let s=i.data??{};switch(i.type){case"intent-progress":{let o=s.chat_log_delta;if(!o)break;let r=o.role==="assistant";typeof o.content=="string"&&o.content?(n.onText(o.content,r&&t),t=!0):r&&t&&n.onText("",!0);break}case"intent-end":{if(e)break;let o=s.intent_output??{},r=o.response?.speech?.plain?.speech??"";o.response?.response_type==="error"&&!t?n.onError(r||"The assistant could not answer."):n.onDone({speech:r,conversationId:o.conversation_id??null,continueConversation:o.continue_conversation===!0}),e=!0;break}case"error":e||n.onError(De(s)),e=!0;break;case"run-end":e||n.onError("The assistant did not answer."),e=!0;break}return e}}function De(n){switch(n.code){case"stt-no-text-recognized":return"I didn't catch that.";case"stt-stream-failed":case"stt-provider-unsupported-metadata":return"I couldn't hear you: speech recognition isn't working.";case"tts-failed":return"I couldn't say the answer out loud.";case"timeout":return"That took too long."}return n.message||n.code||"The assistant could not answer."}function Ne(n,e){let t={type:"assist_pipeline/run",...e,conversation_id:n.conversationId??null};return n.pipeline&&(t.pipeline=n.pipeline),t}async function wt(n,e,t,i){let s,o=new Promise(d=>s=d),r=Ue(i),c=d=>{r(d),(d.type==="error"||d.type==="run-end")&&s()},l=Ne(t,{start_stage:"intent",end_stage:"intent",input:{text:e}}),h;try{h=await n.connection.subscribeMessage(c,l)}catch(d){i.onError(d?.message||"Home Assistant refused the request.");return}await o;try{await h()}catch{}}var xt=n=>{n.replaceChildren();let e=document.createElement("ha-icon");e.setAttribute("icon","mdi:cat"),e.className="face-icon";let t=document.createElement("div");t.className="face-status",n.append(e,t);let i={idle:"",listening:"Listening\u2026",thinking:"Thinking\u2026",speaking:"",error:"Something went wrong"};return{setState(s){n.dataset.state=s,t.textContent=i[s]},setLevel(){},setDark(){},destroy(){n.replaceChildren()}}};var G={BOOT:0,IDLE:1,LISTEN:4,THINK:5,SPEAK:6,ERROR:8},kt={idle:G.IDLE,listening:G.LISTEN,thinking:G.THINK,speaking:G.SPEAK,error:G.ERROR},hi=30,ui=12,pi=2,gi=1e3,fi=6,ne;function mi(){if(!ne){let n=new URL(import.meta.url),e=new URL(`kattio-face.wasm${n.search}`,n);ne=(async()=>{let t=await fetch(e);if(!t.ok)throw new Error(`${e.pathname}: HTTP ${t.status}`);return WebAssembly.compile(await t.arrayBuffer())})(),ne.catch(()=>ne=void 0)}return ne}async function vi(){let n=await mi(),e,t={clock_time_get:(o,r,c)=>(new DataView(e.buffer).setBigUint64(c,BigInt(Math.round(performance.now()*1e6)),!0),0),fd_close:()=>8,fd_seek:()=>8,fd_write:()=>8},s=(await WebAssembly.instantiate(n,{wasi_snapshot_preview1:t})).exports;return e=s.memory,s._initialize(),s.face_init(Math.random()*4294967295>>>0||1),s}function $t(n){return e=>{e.replaceChildren();let t=document.createElement("canvas");t.className="face-canvas",t.setAttribute("role","img"),t.setAttribute("aria-label","Kattio"),e.append(t);let i=t.getContext("2d"),s,o,r=!1,c="idle",l=!1,h=-1,d=0,u=0,b=0,f=0,S=0,x=!0,C=()=>{if(!s)return;let m=e.getBoundingClientRect(),k=Math.min(window.devicePixelRatio||1,pi),E=Math.max(1,Math.round(m.width*k)),P=Math.max(1,Math.round(m.height*k)),H=Math.min(1,gi/Math.max(E,P));E=Math.max(1,Math.round(E*H)),P=Math.max(1,Math.round(P*H)),!(E===t.width&&P===t.height&&u)&&(t.width=E,t.height=P,u=s.face_resize(E,P),S=0)},O=new ResizeObserver(C);O.observe(e);let re=()=>{if(!s||!i||!u)return;s.face_render(l?1:0);let m=new Uint8ClampedArray(s.memory.buffer,u,t.width*t.height*4);i.putImageData(new ImageData(m,t.width,t.height),0,0);let k=s.face_glow(l?1:0);k!==h&&(h=k,e.style.setProperty("--face-glow",`#${k.toString(16).padStart(6,"0")}`))},ae=m=>{if(r||(b=requestAnimationFrame(ae),!s))return;let k=f?Math.min((m-f)/1e3,.25):0;f=m,d=Math.max(0,d-fi*k*d-.02*k),s.face_set_level(d),x=s.face_update(k)!==0||x;let E=1e3/(x||c==="speaking"?hi:ui);m-S>=E-2&&(S=m,re(),x=!1)},q=()=>{s&&(s.face_poke(),x=!0)};return t.addEventListener("click",q),vi().then(m=>{r||(s=m,C(),c!=="idle"&&s.face_set_mood(kt[c]),b=requestAnimationFrame(ae))},m=>{console.warn("Kattio face: could not load the face engine, showing a simpler one",m),!r&&(O.disconnect(),o=n(e),o.setState(c))}),{setState(m){if(o)return o.setState(m);let k=m!==c;c=m,!(!s||!k)&&(m==="idle"&&s.face_get_mood()===G.BOOT||(s.face_set_mood(kt[m]),x=!0))},setLevel(m){if(o)return o.setLevel(m);d=Math.max(d,Math.min(1,Math.max(0,m)))},setDark(m){if(o)return o.setDark(m);m!==l&&(l=m,h=-1,S=0)},destroy(){r=!0,cancelAnimationFrame(b),O.disconnect(),t.removeEventListener("click",q),o?.destroy(),e.replaceChildren(),e.style.removeProperty("--face-glow")}}}}var L={theme:"auto",start:"text",keepAwake:!1,greeting:"",history:!0,resume:!1,resumeAnyDevice:!1},ze=300,St="kattio-panel:settings:v1",ve=(n,e)=>typeof n=="boolean"?n:e;function At(){try{let n=JSON.parse(localStorage.getItem(St)||"null");if(n&&typeof n=="object")return{theme:["auto","light","dark"].includes(n.theme)?n.theme:L.theme,start:["text","speak"].includes(n.start)?n.start:L.start,keepAwake:ve(n.keepAwake,L.keepAwake),greeting:typeof n.greeting=="string"?n.greeting.slice(0,ze):L.greeting,history:ve(n.history,L.history),resume:ve(n.resume,L.resume),resumeAnyDevice:ve(n.resumeAnyDevice,L.resumeAnyDevice)}}catch{}return{...L}}function Et(n){try{return localStorage.setItem(St,JSON.stringify(n)),!0}catch{return!1}}var Y=class n{constructor(){this.lock=null;this.wanted=!1;this.onVisible=()=>{document.visibilityState==="visible"&&this.acquire()}}static get supported(){return"wakeLock"in navigator||!!A()?.keepScreenOn}set(e){if(e===this.wanted)return;this.wanted=e;let t=A();if(t?.keepScreenOn)return t.keepScreenOn(e);e?(document.addEventListener("visibilitychange",this.onVisible),this.acquire()):(document.removeEventListener("visibilitychange",this.onVisible),this.lock?.release().catch(()=>{}),this.lock=null)}async acquire(){if(!(!this.wanted||this.lock||!n.supported||document.visibilityState!=="visible"))try{let e=await navigator.wakeLock.request("screen");if(!this.wanted){e.release();return}this.lock=e,e.addEventListener?.("release",()=>{this.lock===e&&(this.lock=null)})}catch{}}},Tt="kattio-panel:last:v1";function Mt(n){try{let e=JSON.parse(localStorage.getItem(Tt)||"null");if(e&&e.userId===n&&Array.isArray(e.messages))return{conversationId:e.conversationId??null,messages:e.messages}}catch{}return null}function Ct(n,e){try{localStorage.setItem(Tt,JSON.stringify({userId:n,...e}))}catch{}}async function Pt(n,e=!1){return(await n.callWS({type:"kattio/history/list",everyone:e})).conversations}function _e(n,e){return n.callWS({type:"kattio/history/get",conversation_id:e??null})}function Lt(n,e,t){return n.callWS({type:"kattio/history/save",conversation_id:e,messages:t})}function It(n,e){return n.callWS({type:"kattio/history/delete",conversation_id:e})}function Rt(n,e=Date.now()){let t=new Date(n*1e3),i=(e-t.getTime())/1e3;if(i<60)return"just now";if(i<3600)return`${Math.floor(i/60)} min ago`;let s=new Date(e);s.setHours(0,0,0,0);let o=864e5;return t.getTime()>=s.getTime()?t.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):t.getTime()>=s.getTime()-o?"yesterday":t.getTime()>=s.getTime()-6*o?t.toLocaleDateString([],{weekday:"short"}):t.toLocaleDateString([],{day:"numeric",month:"short"})}function Ot(){let n=new Uint8Array(8);crypto.getRandomValues(n);let e=[...n].map(t=>t.toString(16).padStart(2,"0")).join("");return`kattio-${Date.now().toString(36)}-${e}`}function M(){let n=new Uint8Array(6);return crypto.getRandomValues(n),`p-${[...n].map(e=>e.toString(16).padStart(2,"0")).join("")}`}var Ht={quietEndMs:8e3,speechRms:.02,speechMs:250,maxRequestMs:3e4,replayLeadMs:400};function Ut(n){let e=n?.values??{},t=(s,o,r)=>{let c=e[s];return typeof c=="number"&&Number.isFinite(c)&&c>=0?c*o:r},i=Ht;return{quietEndMs:t("turn.listen.quiet_end_s",1e3,i.quietEndMs),speechRms:t("turn.listen.speech_rms",1,i.speechRms),speechMs:t("turn.listen.speech_ms",1,i.speechMs),maxRequestMs:t("turn.end.max_turn_s",1e3,i.maxRequestMs),replayLeadMs:t("interrupt.replay_lead_ms",1,i.replayLeadMs)}}var K=16e3,_i=8e3,Fe=4,be=8,bi=`
registerProcessor("kattio-mic", class extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
});`;function yi(){let e=new DataView(new ArrayBuffer(1644)),t=(s,o)=>[...o].forEach((r,c)=>e.setUint8(s+c,r.charCodeAt(0)));t(0,"RIFF"),e.setUint32(4,36+800*2,!0),t(8,"WAVEfmt "),e.setUint32(16,16,!0),e.setUint16(20,1,!0),e.setUint16(22,1,!0),e.setUint32(24,8e3,!0),e.setUint32(28,16e3,!0),e.setUint16(32,2,!0),e.setUint16(34,16,!0),t(36,"data"),e.setUint32(40,800*2,!0);let i="";return new Uint8Array(e.buffer).forEach(s=>i+=String.fromCharCode(s)),`data:audio/wav;base64,${btoa(i)}`}function Dt(){return!!navigator.mediaDevices?.getUserMedia&&typeof AudioContext<"u"&&window.isSecureContext}var We=class{constructor(e){this.rest=new Float32Array(0);this.pos=0;this.ratio=e/K}push(e){let t=e;this.rest.length&&(t=new Float32Array(this.rest.length+e.length),t.set(this.rest),t.set(e,this.rest.length));let i=this.ratio,s=new Int16Array(Math.max(0,Math.floor((t.length-this.pos)/i))),o=0,r=this.pos;for(;r+i<=t.length&&o<s.length;){let l=Math.floor(r),h=Math.max(l+1,Math.floor(r+i)),d=0;for(let u=l;u<h;u++)d+=t[u];s[o++]=Nt(d/(h-l)),r+=i}let c=Math.floor(r);return this.rest=t.slice(c),this.pos=r-c,s.subarray(0,o)}};function Nt(n){let e=Math.max(-1,Math.min(1,n));return e<0?e*32768:e*32767}var Ke=class{constructor(){this.chunks=[];this.samples=0}add(e){this.chunks.push(e),this.samples+=e.length;let t=_i/1e3*K;for(;this.chunks.length>1&&this.samples-this.chunks[0].length>=t;)this.samples-=this.chunks.shift().length}last(e){let t=Math.min(this.samples,Math.round(e/1e3*K)),i=new Int16Array(t),s=t;for(let o=this.chunks.length-1;o>=0&&s>0;o--){let r=this.chunks[o],c=Math.min(s,r.length);i.set(r.subarray(r.length-c),s-c),s-=c}return i}};function zt(n,e,t){let i={...Ht,...e.tuning??{}},s=new AudioContext;s.resume();let o=new Audio;o.src=yi(),o.play().catch(()=>{});let r;try{let a=s.createMediaElementSource(o);r=s.createAnalyser(),r.fftSize=512,a.connect(r),r.connect(s.destination)}catch{}let c;try{c=new AudioContext({sampleRate:K}),c.resume()}catch{c=void 0}let l,h,d,u=new Ke,b=!1,f,S=0,x=0,C=0,O=0,re,ae=new Promise(a=>re=a),q,m,k=!1,E=(a,p,y)=>{let _=n.connection.socket;if(!_||_.readyState!==WebSocket.OPEN)return;let w=y?new Uint8Array(y.buffer,y.byteOffset,y.byteLength):new Uint8Array(0),$=new Uint8Array(1+p.length+w.byteLength);$[0]=a,$.set(p,1),$.set(w,1+p.length),_.send($)},P=a=>{q!==void 0&&E(q,[x,S&255],a)},H=a=>{a!==x&&(x=a,P())},Wt=a=>{b||(a.type==="ready"?(q=a.handler_id,P()):a.type==="end_of_turn"?a.turn===(S&255)&&f?.open&&x&Fe&&J():a.type==="interrupt"?f?.playing&&Ve((a.ago_ms??0)+i.replayLeadMs):a.type==="elsewhere"&&T("elsewhere"))},le=(a,p)=>{a.handlerId!==void 0&&E(a.handlerId,[],p??void 0)},J=()=>{let a=f;!a||!a.open||(a.open=!1,a.timers.forEach(clearTimeout),H(x&~Fe),a.handlerId!==void 0&&le(a,null),a.heard||t.onState("thinking"))},ce=a=>{a.open=!1,a.ended=!0,a.timers.forEach(clearTimeout),a.unsubscribe?.().catch(()=>{})},qe=()=>{cancelAnimationFrame(O),o.onended=null,o.onerror=null,o.pause(),f?.playing&&(f.playing=!1,H(x&~be))},T=a=>{b||(b=!0,f&&ce(f),qe(),o.removeAttribute("src"),h?.disconnect(),d?.disconnect(),l?.getTracks().forEach(p=>p.stop()),x=0,m?.().catch(()=>{}),c?.close().catch(()=>{}),s.close().catch(()=>{}),document.removeEventListener("visibilitychange",Ye),t.onEnd(a),re())},Be=a=>{if(!(b||a!==f||!a.ended||a.playing)){if(a.failed)return T("error");if(!a.continues)return T("ended");ye(0)}},je=(a,p)=>{if(a.playing||b||a!==f)return;a.playing=!0,H(x|be),o.src=new URL(p,location.href).href;let y=()=>{a.playing&&(a.playing=!1,cancelAnimationFrame(O),H(x&~be),t.onLevel(0),Be(a))};if(o.onended=y,o.onerror=y,o.play().then(()=>{a.playing&&t.onState("speaking")},()=>{console.warn("Kattio: the browser did not play the answer"),y()}),r){let _=new Uint8Array(r.fftSize),w=()=>{if(!a.playing)return;r.getByteTimeDomainData(_);let $=0;for(let Xe of _)$+=(Xe-128)*(Xe-128);t.onLevel(Math.min(1,Math.sqrt($/_.length)/128*4)),O=requestAnimationFrame(w)};O=requestAnimationFrame(w)}},Kt=(a,p)=>{if(b||a!==f||a.ended)return;let y=p.data??{};switch(p.type){case"run-start":a.handlerId=y.runner_data?.stt_binary_handler_id,a.ttsUrl=y.tts_output?.url,a.streamable=!!y.tts_output?.stream_response,a.pending.forEach(_=>le(a,_)),a.pending=[],a.open||le(a,null);break;case"stt-vad-end":J();break;case"stt-end":{J(),a.heard=!0;let _=(y.stt_output?.text??"").trim();t.onHeard(_),t.onState("thinking");break}case"intent-progress":y.tts_start_streaming&&a.streamable&&a.ttsUrl&&je(a,a.ttsUrl);break;case"intent-end":a.continues=y.intent_output?.continue_conversation===!0;break;case"tts-end":y.tts_output?.url&&je(a,y.tts_output.url);break;case"error":if(J(),y.code==="stt-no-text-recognized")return a.heard||t.onHeard(""),ce(a),T("quiet");a.failed=!0;break}(p.type!=="error"||y.code!=="stt-no-text-recognized")&&a.read(p),(p.type==="run-end"||p.type==="error")&&(a.ended=!0,a.unsubscribe?.().catch(()=>{}),Be(a))},ye=a=>{if(b)return;S++;let p={open:!0,pending:a>0?[u.last(a)]:[],heard:!1,streamable:!1,ended:!1,playing:!1,failed:!1,continues:!1,read:Ue(t),timers:[]};f=p,C=a>0?i.speechMs:0,H(x&be|Fe),t.onTurn(),t.onState("listening"),p.timers.push(window.setTimeout(()=>{p===f&&p.open&&C<i.speechMs&&(ce(p),t.onHeard(""),T("quiet"))},i.quietEndMs),window.setTimeout(J,i.maxRequestMs));let y={sample_rate:K};k&&(y.no_vad=!0);let _=Ne({pipeline:e.pipeline,conversationId:e.conversationId()},{start_stage:"stt",end_stage:"tts",input:y});n.connection.subscribeMessage(w=>Kt(p,w),_).then(w=>{p.unsubscribe=w,(b||p!==f||p.ended)&&w().catch(()=>{})},w=>{p!==f||b||(t.onError(w?.message||De({})),T("error"))})},Ve=a=>{let p=f;b||!p?.playing||(qe(),t.onLevel(0),ce(p),t.onInterrupted(),ye(a))},Ge=a=>{if(b||!a.length)return;u.add(a);let p=0;for(let w=0;w<a.length;w++)p+=a[w]*a[w];let y=Math.sqrt(p/a.length)/32768;if(f?.open){let w=C;C=y>=i.speechRms?C+a.length/K*1e3:Math.max(0,C-5),w<i.speechMs&&C>=i.speechMs&&t.onSpeech?.()}P(a);let _=f;_?.open&&(_.handlerId===void 0?_.pending.push(a):le(_,a))},Ye=()=>{document.visibilityState==="hidden"&&T("hidden")},Je=async a=>{d=a.createMediaStreamSource(l);let p=a.sampleRate===K?null:new We(a.sampleRate),y=_=>{if(p)return Ge(p.push(_));let w=new Int16Array(_.length);for(let $=0;$<_.length;$++)w[$]=Nt(_[$]);Ge(w)};try{let _=URL.createObjectURL(new Blob([bi],{type:"application/javascript"}));await a.audioWorklet.addModule(_),URL.revokeObjectURL(_);let w=new AudioWorkletNode(a,"kattio-mic");w.port.onmessage=$=>y($.data),h=w}catch{let _=a.createScriptProcessor(2048,1,1);_.onaudioprocess=w=>y(w.inputBuffer.getChannelData(0)),h=_}d.connect(h),h.connect(a.destination)};return(async()=>{t.onState("starting");try{l=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:!0,noiseSuppression:!1,autoGainControl:!0,channelCount:1}})}catch(a){let p=a?.name==="NotAllowedError"||a?.name==="SecurityError";return t.onError(p?"The microphone isn't allowed here. Allow it for Home Assistant (in the browser or the app's settings).":"No microphone was found."),T("error")}if(b)return T("stopped");try{if(!c)throw new Error("no 16 kHz");await Je(c)}catch{c?.close().catch(()=>{}),c=void 0,h=void 0;try{await Je(s)}catch(a){return t.onError(`The microphone could not be opened: ${a?.message||a}`),T("error")}}if(!b){if(document.addEventListener("visibilitychange",Ye),e.turnDetection){try{m=await n.connection.subscribeMessage(Wt,{type:"kattio/voice/stream"}),k=!0}catch(a){console.warn("Kattio: no turn detection:",a?.message||a?.code||a)}if(b){m?.().catch(()=>{});return}}ye(0)}})(),{stop(){T("stopped")},interrupt(){Ve(0)},done:ae}}var Ft="kattio-panel:conversation:v1",wi=200,xi=24,ki=720,$i=$t(xt),I=1,oe=class extends D{constructor(){super(...arguments);this.narrow=!1;this._messages=[];this._busy=!1;this._draft="";this._settings={...L};this._settingsOpen=!1;this._wide=!1;this._dark=!1;this._conversationId=null;this._follow=!0;this._autoScroll=!1;this._behind=!1;this._smooth=!1;this._touching=!1;this._voicePhase="off";this._started=!1;this._opened=!1;this._historyOpen=!1;this._history=null;this._historyEveryone=!1;this._historyError="";this._confirmDelete=null;this._readOnly=null;this._banner=null;this._pushOn=null;this._pushError="";this._logResize=new ResizeObserver(()=>{this._follow&&this._scrollToEnd(!1)});this._awake=new Y;this._resize=new ResizeObserver(([t])=>{let{width:i,height:s}=t.contentRect;this._wide=i>=ki&&i>s*1.05});this._onLive=t=>{let i=!!t.conversation_id&&t.conversation_id===this._conversationId&&!this._readOnly,s={id:I++,mid:t.message_id||M(),role:"assistant",text:t.text};if(i&&this._messages.some(r=>r.mid===s.mid))return;if(t.type==="message"&&i){this._smooth=!0,this._messages=[...this._messages,s],this._save();return}if(i){this._messages=[...this._messages,s],this._save(!1);return}let o=this._ownAside;this._readOnly&&o&&t.conversation_id&&t.conversation_id===o.conversationId&&(o.messages.some(r=>r.mid===s.mid)||(o.messages=[...o.messages,s])),this._banner=t};this._used=()=>this._live?.used();this._openHistory=()=>{this._historyOpen=!0,this._confirmDelete=null,this._loadHistory(this._historyEveryone)};this._leaveReadOnly=()=>{let t=this._ownAside;this._readOnly=null,this._ownAside=void 0,this._messages=t?.messages??[],this._conversationId=t?.conversationId??null,this._follow=!0,this._behind=!1};this._fitHeight=()=>{let t=window.visualViewport,i=t?t.offsetTop+t.height:window.innerHeight,s=this.getBoundingClientRect().top;this.style.height=`${Math.max(240,Math.round(i-Math.max(0,s)))}px`};this._onWindowKey=t=>{t.key==="Escape"&&(this._settingsOpen?this._settingsOpen=!1:this._historyOpen&&(this._historyOpen=!1))};this._openSettings=()=>{this._settingsOpen=!0,!A()&&V()&&(this._pushOn=null,me(this.hass).then(t=>this._pushOn=t).catch(()=>this._pushOn=!1))};this._appTalk=()=>{!this._opened||this._readOnly||!this._allowed||A()?.takeTalkRequest?.()&&this._voicePhase==="off"&&this._startTalk()};this._onSpeak=()=>{this._voicePhase==="off"?this._startTalk():this._talk?.stop()};this._onFaceTap=()=>{this._voicePhase==="speaking"&&this._talk?.interrupt()};this._onScroll=()=>{let t=this._log;t&&(t.scrollHeight-t.scrollTop-t.clientHeight<xi?(this._follow=!0,this._autoScroll=!1,this._behind=!1):this._autoScroll||(this._follow=!1))};this._onReaderScroll=()=>{this._autoScroll=!1};this._onWheel=t=>{t.deltaY<0?this._readBack():this._autoScroll=!1};this._onTouch=()=>{this._touching=!0,this._autoScroll=!1};this._onTouchEnd=()=>{this._touching=!1,this._onScroll(),this._follow&&this._scrollToEnd(!1)};this._onLogKey=t=>{["ArrowUp","PageUp","Home"].includes(t.key)?this._readBack():this._autoScroll=!1};this._jump=()=>{this._follow=!0,this._behind=!1,this._scrollToEnd(!0)}}get _config(){return this.panel?.config??{}}get _title(){return this._config.title||"Kattio"}get _allowed(){let t=this._config.users??[];return t.length===0||!!this.hass?.user?.id&&t.includes(this.hass.user.id)}connectedCallback(){super.connectedCallback(),this._settings=At(),this._resize.observe(this),window.addEventListener("keydown",this._onWindowKey),window.addEventListener(Oe,this._appTalk),window.addEventListener("resize",this._fitHeight),window.visualViewport?.addEventListener("resize",this._fitHeight),this.addEventListener("pointerdown",this._used),this.addEventListener("keydown",this._used),requestAnimationFrame(this._fitHeight)}disconnectedCallback(){super.disconnectedCallback(),this._resize.disconnect(),this._logResize.disconnect(),this._observedLog=void 0,this._talk?.stop(),window.removeEventListener("keydown",this._onWindowKey),window.removeEventListener(Oe,this._appTalk),window.removeEventListener("resize",this._fitHeight),window.visualViewport?.removeEventListener("resize",this._fitHeight),this.removeEventListener("pointerdown",this._used),this.removeEventListener("keydown",this._used),this._live?.stop(),this._live=void 0,this._stopAutoPush?.(),this._stopAutoPush=void 0,this._started=!1,this._awake.set(!1),this._face?.destroy(),this._face=void 0}willUpdate(t){if(!this._started&&this.hass?.user?.id&&(this._started=!0,this._start().finally(()=>{this._opened=!0,this._appTalk(),this._live=new ge(()=>this.hass,this._onLive),this._live.start(this._readOnly?null:this._conversationId,!!A()),A()||(this._stopAutoPush=yt(()=>this.hass))})),t.has("hass")||t.has("_settings")){let i=this._settings.theme;this._dark=i==="dark"||i==="auto"&&!!this.hass?.themes?.darkMode}(t.has("_settings")||t.has("_voicePhase"))&&this._awake.set(this._settings.keepAwake||this._voicePhase!=="off")}updated(t){let i=this._log;i!==this._observedLog&&(this._logResize.disconnect(),i&&this._logResize.observe(i),this._observedLog=i??void 0),this._live?.showing(this._readOnly?null:this._conversationId),t.has("_messages")&&(this._follow&&!this._touching?this._scrollToEnd(this._smooth):this._messages.length&&(this._behind=!0)),this._smooth=!1;let s=this.renderRoot.querySelector(".face");s&&!this._face?(this._face=$i(s),this._face.setDark(this._dark),this._face.setState("idle")):!s&&this._face&&(this._face.destroy(),this._face=void 0),t.has("_dark")&&(this._face?.setDark(this._dark),A()?.setTheme?.(this._dark,getComputedStyle(this).backgroundColor))}render(){return this._allowed?v`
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
                ${this._messages.length===0?this._empty():this._messages.map(t=>this._message(t))}
              </div>
            </div>
            ${this._behind?v`<button class="jump" title="Go to the newest" aria-label="Go to the newest" @click=${this._jump}>
                  <ha-icon icon="mdi:arrow-down"></ha-icon>
                </button>`:g}
          </div>
          ${this._banner?this._bannerBar():g}
          ${this._readOnly?this._readOnlyBar():this._composer()}
        </div>
      </div>
      ${this._settingsOpen?this._settingsSheet():g} ${this._historyOpen?this._historySheet():g}
    `:v`
        ${this._toolbar(!1)}
        <div class="denied">${this._title} is not set up for you. Ask whoever runs this Home Assistant.</div>
      `}_toolbar(t){return v`<div class="toolbar">
      <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
      <div class="title">${this._title}</div>
      ${t&&this._settings.history?v`<button class="icon" title="Conversations" aria-label="Conversations" @click=${this._openHistory}>
            <ha-icon icon="mdi:history"></ha-icon>
          </button>`:g}
      ${t?v`<button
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
            </button>`:g}
    </div>`}get _defaultGreeting(){return`Hi, I'm ${this._title}.
Write or talk to me below. You can pet me too.`}_empty(){let t=this._settings.greeting.trim()||this._defaultGreeting,[i,...s]=t.split(`
`);return v`<div class="empty">
      <div class="empty-title">${i}</div>
      ${s.length?v`<div class="empty-text">${s.join(`
`).trim()}</div>`:g}
    </div>`}_message(t){let i=t.role==="user"?"Listening":"Thinking";return v`<div class="msg ${t.role}">${t.text||(t.pending?v`<span class="dots" aria-label=${i}><i></i><i></i><i></i></span>`:g)}</div>`}_composer(){let t=!this._busy&&!!this._draft.trim(),i=this._voicePhase,s=Dt(),[o,r]=i==="off"?["mdi:microphone",s?`Talk with ${this._title}`:"Talking needs the microphone, which this browser doesn't allow here"]:i==="listening"?["mdi:microphone","End the conversation"]:["mdi:stop","End the conversation"];return v`<div class="composer">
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
        <button class="icon small send" title="Send" aria-label="Send" ?disabled=${!t} @click=${this._send}>
          <ha-icon icon="mdi:send"></ha-icon>
        </button>
      </div>
      <button
        class="icon speak ${i}"
        title=${r}
        aria-label=${r}
        ?disabled=${i==="off"&&(this._busy||!s)}
        @click=${this._onSpeak}
      >
        <ha-icon icon=${o}></ha-icon>
      </button>
    </div>`}_settingsSheet(){let t=this._settings,i=(s,o,r,c=!1)=>v`<button
        class="choice ${t[s]===o?"on":""}"
        role="radio"
        aria-checked=${t[s]===o?"true":"false"}
        ?disabled=${c}
        @click=${()=>this._set(s,o)}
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
            ${i("theme","auto","Auto")} ${i("theme","light","Light")}
            ${i("theme","dark","Dark")}
          </div>
        </div>
        <div class="setting">
          <div class="label">Start in</div>
          <div class="choices" role="radiogroup" aria-label="Start in">
            ${i("start","text","Text")} ${i("start","speak","Speak")}
          </div>
          <div class="note">
            ${t.start==="speak"?v`A wake word comes in a later version. Until then the page opens in text mode: tap the
                  microphone to start talking (it listens again after every answer, until you're quiet or Kattio
                  ends the conversation).`:v`Opens quietly: nothing is said out loud, and the microphone stays off until you tap it.`}
          </div>
        </div>
        <div class="setting">
          <label class="label" for="greeting">Greeting</label>
          <textarea
            id="greeting"
            rows="3"
            maxlength=${ze}
            placeholder=${this._defaultGreeting}
            .value=${t.greeting}
            @input=${s=>this._set("greeting",s.target.value)}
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
        <label class="setting toggle sub ${t.resume?"":"off"}">
          <div>
            <div class="label">From any device</div>
            <div class="note">
              ${t.history?"Your most recent conversation, wherever it was. Off: the last one on this device.":"Needs the conversation history."}
            </div>
          </div>
          ${this._switch("resumeAnyDevice",!t.resume||!t.history)}
        </label>
        <label class="setting toggle">
          <div>
            <div class="label">Keep the screen on</div>
            <div class="note">
              ${Y.supported?"While this page is open, for a tablet on the wall.":"This browser can't keep the screen on."}
            </div>
          </div>
          <input
            type="checkbox"
            role="switch"
            .checked=${t.keepAwake}
            ?disabled=${!Y.supported}
            @change=${s=>this._set("keepAwake",s.target.checked)}
          />
        </label>
        ${A()?g:v`<label class="setting toggle">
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
                @change=${s=>this._togglePush(s.target.checked)}
              />
            </label>`}
        <div class="sheet-foot">Kept on this device only, in this browser.</div>
      </div>`}async _togglePush(t){this._pushError="",this._pushOn=null;try{await fe(this.hass,t),this._pushOn=t}catch(i){this._pushError=i?.message||"Notifications could not be turned on.",this._pushOn=await me(this.hass).catch(()=>!1)}}_switch(t,i=!1){return v`<input
      type="checkbox"
      role="switch"
      .checked=${this._settings[t]&&!i}
      ?disabled=${i}
      @change=${s=>this._set(t,s.target.checked)}
    />`}_bannerBar(){let t=this._banner;return v`<div class="readonly banner">
      <ha-icon icon="mdi:cat"></ha-icon>
      <div class="readonly-text">${t.text}</div>
      ${t.conversation_id?v`<button class="pill" @click=${()=>this._openById(t.conversation_id)}>Open</button>`:g}
      <button class="icon" title="Close" aria-label="Close" @click=${()=>this._banner=null}>
        <ha-icon icon="mdi:close"></ha-icon>
      </button>
    </div>`}async _openById(t){this._banner=null,await this._openConversation({id:t})}_readOnlyBar(){return v`<div class="readonly">
      <ha-icon icon="mdi:eye-outline"></ha-icon>
      <div class="readonly-text">${this._readOnly.name||"Someone else"}'s conversation, read only</div>
      <button class="pill" @click=${this._leaveReadOnly}>Back to mine</button>
    </div>`}_historySheet(){let t=!!this.hass?.user?.is_admin,i=this._history;return v`<div class="scrim" @click=${()=>this._historyOpen=!1}></div>
      <div class="sheet history" role="dialog" aria-modal="true" aria-labelledby="history-title">
        <div class="sheet-head">
          <div id="history-title" class="sheet-title">Conversations</div>
          <button class="icon" aria-label="Close" title="Close" @click=${()=>this._historyOpen=!1}>
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </div>
        ${t?v`<div class="choices" role="radiogroup" aria-label="Whose">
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
            </div>`:g}
        <div class="convs">
          ${this._historyError?v`<div class="conv-empty">${this._historyError}</div>`:i===null?v`<div class="conv-empty">Loading…</div>`:i.length===0?v`<div class="conv-empty">No conversations yet.</div>`:i.map(s=>this._conversationRow(s))}
        </div>
        <div class="sheet-foot">The 20 most recent are kept for each person.</div>
      </div>`}_conversationRow(t){let i=t.id===this._conversationId&&!this._readOnly,s=this._confirmDelete===t.id;return v`<div class="conv ${i?"current":""}">
      <button class="conv-open" @click=${()=>this._openConversation(t)}>
        <div class="conv-title">${t.title||"Untitled"}</div>
        <div class="conv-meta">
          ${t.mine?g:v`<span class="conv-who">${t.user_name||"Someone"}</span> · `}${Rt(t.updated)}
          · ${Math.ceil(t.count/2)} ${t.count>2?"questions":"question"}${i?" \xB7 open now":""}
        </div>
      </button>
      ${i&&this._talk?g:s?v`<button class="pill danger" @click=${()=>this._delete(t)}>Delete</button>`:v`<button
            class="icon small"
            title="Delete"
            aria-label="Delete ${t.title}"
            @click=${()=>this._confirmDelete=t.id}
          >
            <ha-icon icon="mdi:delete-outline"></ha-icon>
          </button>`}
    </div>`}async _loadHistory(t){this._historyEveryone=t,this._history=null,this._historyError="",this._confirmDelete=null;try{this._history=await Pt(this.hass,t)}catch(i){this._historyError=i?.code==="unknown_command"?"The history needs a newer version of the Kattio integration.":i?.message||"The conversations could not be loaded."}}async _openConversation(t){if(this._busy)return;this._confirmDelete=null;let i;try{i=await _e(this.hass,t.id)}catch(s){this._historyError=s?.message||"The conversation could not be opened.";return}if(!i){this._historyError="That conversation is gone.";return}if(this._historyOpen=!1,!i.mine){this._readOnly||(this._ownAside={messages:this._messages,conversationId:this._conversationId}),this._readOnly={name:i.user_name},this._show({conversationId:null,messages:i.messages});return}this._readOnly=null,this._ownAside=void 0,this._show({conversationId:i.id,messages:i.messages}),this._save(!1)}async _delete(t){if(this._confirmDelete=null,t.id===this._conversationId&&!this._readOnly&&(this._talk||this._busy)){this._historyError="End the conversation first, then delete it.";return}try{await It(this.hass,t.id)}catch(i){this._historyError=i?.message||"The conversation could not be deleted.";return}this._history=(this._history??[]).filter(i=>i.id!==t.id),t.id===this._conversationId&&!this._readOnly&&this._newConversation()}_set(t,i){this._settings={...this._settings,[t]:i},Et(this._settings)}_onKey(t){t.key==="Enter"&&!t.isComposing&&(t.preventDefault(),this._send())}async _send(){let t=this._draft.trim();if(!t||this._busy||!this.hass)return;this._draft="",this._busy=!0;let i={id:I++,mid:M(),role:"assistant",text:"",pending:!0};this._smooth=!0,this._follow=!0,this._behind=!1,this._messages=[...this._messages,{id:I++,mid:M(),role:"user",text:t},i],this._face?.setState("thinking");let s=()=>this._messages=[...this._messages];await wt(this.hass,t,{pipeline:this._config.pipeline,conversationId:this._ensureConversationId()},{onText:(o,r)=>{i.text+=(r&&i.text?`

`:"")+o,this._face?.setState("speaking"),o&&this._face?.setLevel(.45+Math.random()*.4),s()},onDone:({speech:o,conversationId:r})=>{i.text.trim()||(i.text=o),i.pending=!1,this._conversationId=r??this._conversationId,this._face?.setState("idle"),s()},onError:o=>{i.pending=!1,i.text||(this._messages=this._messages.filter(r=>r!==i)),this._messages=[...this._messages,{id:I++,mid:M(),role:"error",text:o}],this._face?.setState("error")}}),this._busy=!1,this._save()}_startTalk(){if(this._busy||!this.hass||this._talk)return;this._busy=!0,this._voicePhase="starting",this._smooth=!0,this._follow=!0,this._behind=!1;let t,i,s=!1,o=()=>this._messages=[...this._messages],r=()=>(i||(i={id:I++,mid:M(),role:"assistant",text:"",pending:!0},this._messages=[...this._messages,i]),i),c=()=>{this._messages=this._messages.filter(l=>!l.pending||l.text).map(l=>l.pending?{...l,pending:!1}:l)};this._live?.talking(!0),this._talk=zt(this.hass,{pipeline:this._config.pipeline,conversationId:()=>this._ensureConversationId(),turnDetection:!!this._config.turn_detection,tuning:Ut(this._config.tuning)},{onState:l=>{this._voicePhase=l,l!=="starting"?this._face?.setState(l):this._face?.setState("listening")},onSpeech:()=>this._live?.used(),onTurn:()=>{this._live?.used(),c(),t={id:I++,mid:M(),role:"user",text:"",pending:!0},i=void 0,this._messages=[...this._messages,t]},onHeard:l=>{t&&(l?(t.text=l,t.pending=!1,r(),o()):this._messages=this._messages.filter(h=>h!==t))},onText:(l,h)=>{let d=r();d.text+=(h&&d.text?`

`:"")+l,o()},onDone:({speech:l,conversationId:h})=>{let d=r();d.text.trim()||(d.text=l),d.pending=!1,d.text.trim()||(this._messages=this._messages.filter(u=>u!==d)),this._conversationId=h??this._conversationId,o(),this._save()},onError:l=>{s=!0,c(),this._messages=[...this._messages,{id:I++,mid:M(),role:"error",text:l}],this._face?.setState("error")},onInterrupted:()=>{i&&(i.text=i.text.trimEnd()+" \u2026",i.pending=!1,o())},onLevel:l=>this._face?.setLevel(l),onEnd:l=>{let h=!!t?.text&&!!i?.pending;c(),l==="stopped"&&h?this._messages=[...this._messages,{id:I++,mid:M(),role:"note",text:"Stopped."}]:l==="elsewhere"&&(this._messages=[...this._messages,{id:I++,mid:M(),role:"note",text:"Continued on another device."}]),s||this._face?.setState("idle"),this._talk=void 0,this._live?.talking(!1),this._voicePhase="off",this._busy=!1,this._save()}})}_ensureConversationId(){return this._conversationId??=Ot(),this._conversationId}_newConversation(){this._readOnly=null,this._ownAside=void 0,this._messages=[],this._follow=!0,this._behind=!1,this._conversationId=null,this._face?.setState("idle"),this._save()}get _log(){return this.renderRoot?.querySelector(".messages")??null}_scrollToEnd(t){let i=this._log;i&&(i.scrollHeight-i.scrollTop-i.clientHeight<1||(this._autoScroll=!0,i.scrollTo({top:i.scrollHeight,behavior:t?"smooth":"auto"})))}_readBack(){this._autoScroll=!1,this._follow=!1}_save(t=!0){if(this._readOnly)return;let i=this.hass?.user?.id??"",s=this._messages.filter(r=>!r.pending).slice(-(this._config.max_messages||wi)).map(({mid:r,role:c,text:l})=>({id:r,role:c,text:l})),o={conversationId:this._conversationId,messages:s};try{sessionStorage.setItem(Ft,JSON.stringify({userId:i,...o}))}catch{}i&&(Ct(i,o),t&&this._settings.history&&this._conversationId&&s.length&&Lt(this.hass,this._conversationId,s).catch(r=>console.warn("Kattio: the conversation was not kept in Home Assistant",r)))}async _start(){let t=this.hass.user.id,i=new URLSearchParams(window.location.search),s=i.get("conversation");if(s){i.delete("conversation");let c=i.toString();window.history.replaceState(window.history.state,"",window.location.pathname+(c?`?${c}`:""));try{let l=await _e(this.hass,s);if(l?.mine){this._show({conversationId:l.id,messages:l.messages}),this._save(!1);return}if(!l){this._show({conversationId:s,messages:[{role:"note",text:"Continuing a conversation."}]});return}}catch(l){console.warn("Kattio: the conversation from the link could not be opened",l)}}try{let c=JSON.parse(sessionStorage.getItem(Ft)||"null");if(c&&c.userId===t&&Array.isArray(c.messages)){this._show(c);return}}catch{}let o=this._settings;if(!o.resume)return;if(o.resumeAnyDevice&&o.history)try{let c=await _e(this.hass);c?.mine&&!this._messages.length&&(this._show({conversationId:c.id,messages:c.messages}),this._save(!1));return}catch(c){console.warn("Kattio: the most recent conversation could not be loaded; this device's last instead",c)}let r=Mt(t);r&&!this._messages.length&&this._show(r)}_show(t){this._messages=t.messages.filter(i=>i&&typeof i.text=="string"&&["user","assistant","note","error"].includes(i.role)).map(i=>({id:I++,mid:i.id||M(),role:i.role,text:i.text})),this._conversationId=t.conversationId??null,this._follow=!0,this._behind=!1,this._face?.setState("idle")}};oe.properties={hass:{attribute:!1},narrow:{type:Boolean},panel:{attribute:!1},_messages:{state:!0},_busy:{state:!0},_draft:{state:!0},_settings:{state:!0},_settingsOpen:{state:!0},_behind:{state:!0},_historyOpen:{state:!0},_history:{state:!0},_historyEveryone:{state:!0},_historyError:{state:!0},_confirmDelete:{state:!0},_readOnly:{state:!0},_voicePhase:{state:!0},_banner:{state:!0},_pushOn:{state:!0},_pushError:{state:!0},_wide:{type:Boolean,reflect:!0,attribute:"wide"},_dark:{type:Boolean,reflect:!0,attribute:"dark"}},oe.styles=xe`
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
  `;customElements.get("kattio-panel")||customElements.define("kattio-panel",oe);
