(function portal(){
"use strict";
const apps=window.MANABI_CATALOG, subjects=window.MANABI_SUBJECTS, purposes=window.MANABI_PURPOSES;
if(!Array.isArray(apps)||!Array.isArray(subjects))return;
const $=id=>document.getElementById(id);
const key="manabinotobira.catalog.v2";
const load=()=>{try{return JSON.parse(localStorage.getItem(key)||"{}")||{}}catch{return {}}};
const stored=load();
let grade=Number.isInteger(stored.grade)&&stored.grade>=1&&stored.grade<=6?stored.grade:0;
let recent=typeof stored.recent==="string"?stored.recent:"", mode="subject", subject="all", purpose="all", unit="all", query="", onlyNew=false, expandedNew=false;
const save=()=>{try{localStorage.setItem(key,JSON.stringify({grade,recent}))}catch{}};
const node=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
const normalize=s=>String(s||"").normalize("NFKC").toLowerCase().trim();
function button(label,cls,pressed,click,description){const b=node("button",cls);b.type="button";b.setAttribute("aria-pressed",String(pressed));b.append(node("span","",label));if(description)b.append(node("small","",description));b.addEventListener("click",click);return b}
const sub=id=>subjects.find(s=>s[0]===id)||subjects[0];
function gradeLabel(g){return g.length===1?g[0]+"年生":g[g.length-1]-g[0]===g.length-1?g[0]+"〜"+g[g.length-1]+"年生":g.join("・")+"年生"}
const validUrl=a=>typeof a.url==="string"&&a.url.startsWith("https://")&&["live","external","lesson","configured","configured-lesson"].includes(a.releaseStatus);
const allowed=a=>!grade||a.grades.includes(grade);
function match(a,ignoreUnit=false){return allowed(a)&&(mode!=="subject"||subject==="all"||a.subjects.includes(subject))&&(mode!=="purpose"||purpose==="all"||a.purpose.includes(purpose))&&(ignoreUnit||unit==="all"||a.units.includes(unit))&&(!query||normalize([a.title,a.preview,a.freeFeatures,...a.units,...a.subjects.map(x=>sub(x)[1]),...a.purpose.map(x=>purposes.find(p=>p[0]===x)?.[1])].join(" ")).includes(normalize(query)))}
function setGrade(g){grade=g;unit="all";expandedNew=false;if(subject!=="all"&&!apps.some(a=>allowed(a)&&a.subjects.includes(subject)))subject="all";save();render()}
function toggleMode(m){mode=m;subject="all";purpose="all";unit="all";expandedNew=false;render()}
function link(a,label){const anchor=node("a","launch"+(["live","configured"].includes(a.releaseStatus)?"":" external"));anchor.href=a.url;anchor.target="_blank";anchor.rel="noopener noreferrer";anchor.append(node("span","",label),node("span","","↗"));anchor.setAttribute("aria-label",a.title+" "+label+"（新しいタブ）");anchor.addEventListener("click",()=>{recent=a.appId;save();renderRecent()});return anchor}
function card(a){const el=node("article","app-card "+(validUrl(a)?"ready":"pending"));el.dataset.appId=a.appId;el.style.setProperty("--app-accent",sub(a.subjects[0])[4]);const preview=node("div","app-preview");const icon=node("span","icon",a.icon);icon.setAttribute("aria-hidden","true");preview.append(icon,node("span","task",a.preview));el.append(preview);const meta=node("div","meta-row");if(a.isNew)meta.append(node("span","meta new","NEW"));meta.append(node("span","meta",gradeLabel(a.grades)+"目安"),node("span","meta",sub(a.subjects[0])[1]));if(["lesson","configured-lesson"].includes(a.releaseStatus))meta.append(node("span","meta caution","先生と"));if(["configured","configured-lesson"].includes(a.releaseStatus))meta.append(node("span","meta caution","公開確認中"));if(a.releaseStatus==="external")meta.append(node("span","meta caution","外部サイト"));if(!validUrl(a))meta.append(node("span","meta caution",a.releaseStatus==="link-check"?"リンク確認中":"準備中"));el.append(meta,node("h3","",a.title),node("p","",a.freeFeatures));if(a.note&&["lesson","external","configured-lesson"].includes(a.releaseStatus))el.append(node("p","note",a.note));if(validUrl(a))el.append(link(a,["lesson","configured-lesson"].includes(a.releaseStatus)?"先生と開く":a.releaseStatus==="external"?"外部サイトを開く":a.releaseStatus==="configured"?"アプリを開く":"学習をはじめる"));else el.append(node("div","not-ready",a.releaseStatus==="link-check"?"公開先の確認が終わったら開けます":"準備ができたら開けます"));return el}
function renderRecent(){const a=apps.find(a=>a.appId===recent&&validUrl(a));$("recent-panel").hidden=!a;if(a){$("recent-name").textContent=a.title;$("recent-open").href=a.url}}
function renderControls(){const g=$("grades");g.replaceChildren();for(const n of [1,2,3,4,5,6,0]){const b=button(n?n+"年生":"ぜんぶ","grade-choice",grade===n,()=>setGrade(n));g.append(b)}
document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));
$("subjects").hidden=mode!=="subject";$("purposes").hidden=mode!=="purpose";
const sg=$("subjects");sg.replaceChildren(button("すべての教科","choice",subject==="all",()=>{subject="all";unit="all";render()}));for(const s of subjects){if(apps.some(a=>allowed(a)&&a.subjects.includes(s[0])))sg.append(button(s[2]+" "+s[1],"choice",subject===s[0],()=>{subject=s[0];unit="all";render()},s[3]))}
const pg=$("purposes");pg.replaceChildren(button("すべての学び方","choice",purpose==="all",()=>{purpose="all";unit="all";render()}));for(const p of purposes)pg.append(button(p[2]+" "+p[1],"choice",purpose===p[0],()=>{purpose=p[0];unit="all";render()},p[3]));
const topics=[...new Set(apps.filter(a=>match(a,true)).flatMap(a=>a.units))].sort((a,b)=>a.localeCompare(b,"ja"));
$("unit-panel").hidden=mode!=="subject"||subject==="all"||!topics.length;const ug=$("units");ug.replaceChildren(button("ぜんぶのテーマ","choice",unit==="all",()=>{unit="all";render()}));for(const t of topics)ug.append(button(t,"choice",t===unit,()=>{unit=t;render()}))}
function renderNew(){const newApps=apps.filter(a=>a.isNew&&match(a));const list=$("new-cards");list.replaceChildren();const show=expandedNew?newApps:newApps.slice(0,3);for(const a of show)list.append(card(a));if(!newApps.length)list.append(node("p","empty-state","この条件のNEWはまだないよ。学年や教科を変えてみよう。"));$("show-new").textContent=expandedNew?"NEWを3件に戻す":"NEWをすべて見る（"+newApps.length+"件）";$("show-new").hidden=newApps.length<=3}
function renderCatalog(){const results=apps.filter(a=>match(a)&&(!onlyNew||a.isNew));const list=$("catalog-list");list.replaceChildren();$("result-count").textContent=(grade?grade+"年生向け・":"")+results.length+"件（開ける "+results.filter(validUrl).length+"件）";$("clear-new").hidden=!onlyNew;$("jump-results").textContent=results.length+"件のアプリを見にいく ↓";if(!results.length){list.append(node("p","empty-state","見つからなかったよ。学年や教科、検索のことばを変えてみよう。"));return}
for(const s of subjects){const group=results.filter(a=>(mode==="subject"&&subject!=="all"?a.subjects.includes(subject)&&s[0]===subject:a.subjects[0]===s[0]));if(!group.length)continue;const sec=node("section","subject-section");sec.id=s[0];sec.style.setProperty("--subject-accent",s[4]);const h=node("h3","subject-title",s[2]+" "+s[1]);h.append(node("small","",group.length+"件"));const grid=node("div","card-grid-v2");group.sort((a,b)=>Number(validUrl(b))-Number(validUrl(a))||Number(b.isNew)-Number(a.isNew)).forEach(a=>grid.append(card(a)));sec.append(h,grid);list.append(sec)}}
function render(){const focused=document.activeElement;const group=focused?.parentElement?.id;const label=focused?.textContent;renderControls();renderNew();renderCatalog();renderRecent();const filtered=!!(grade||subject!=="all"||purpose!=="all"||unit!=="all"||query||mode!=="subject");const news=$("new"),results=$("results-panel");if(filtered&&news.nextElementSibling===results)news.before(results);else if(!filtered&&results.nextElementSibling===news)results.before(news);if(group&&label&&["grades","subjects","purposes","units"].includes(group)){const replacement=[...$(group).querySelectorAll("button")].find(x=>x.textContent===label);replacement?.focus({preventScroll:true})}}
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>toggleMode(b.dataset.mode)));
$("search").addEventListener("input",e=>{query=e.target.value;unit="all";expandedNew=false;render()});
$("jump-results").addEventListener("click",()=>{$("result-heading").focus({preventScroll:true});$("results-panel").scrollIntoView({block:"start",behavior:"auto"})});
$("reset-filters").addEventListener("click",()=>{grade=0;subject=purpose=unit="all";query="";onlyNew=false;expandedNew=false;mode="subject";$("search").value="";save();render()});
$("reset-grade").addEventListener("click",()=>setGrade(0));
$("show-new").addEventListener("click",()=>{expandedNew=!expandedNew;renderNew()});
$("clear-new").addEventListener("click",()=>{onlyNew=false;render()});
$("clear-history").addEventListener("click",()=>{if(window.confirm("この端末に保存した学年と、前回開いたアプリの記録だけを消しますか？ 各アプリの学習記録は消えません。")){try{localStorage.removeItem(key)}catch{} grade=0;recent="";subject=purpose=unit="all";query="";onlyNew=false;$("search").value="";render()}});
if(location.hash&&subjects.some(s=>"#"+s[0]===location.hash)){grade=0;subject=location.hash.slice(1);mode="subject"}
render();
})();
