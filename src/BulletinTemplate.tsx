import React from "react";

// Bulletin 7ème CTEB — modèle IGE/P.S./015. Un seul composant réutilisable.
// Aucune donnée en dur : école, cours, élèves et notes arrivent en props.
// Vide = non noté, jamais 0. Aucune note, aucun nom, aucune ville inventés.

export type BulletinSchool={nom?:string;adresse?:string;ville?:string;province?:string;commune?:string;directeur?:string;docNumber?:string;logoInitials?:string;logoShape?:string;logoColor?:string};
export type BulletinStudent={matricule:string;dossier?:string;nom:string;postnom?:string;prenom:string;sexe:string;naissance:string;lieu:string};
export type BulletinCourse={nom:string;classe:string;enseignant?:string;domaine?:string;coeff?:number};
export type BulletinGrade={eleve:string;matiere:string;classe:string;periode:string;note:number;max:number;coeff:number;statut?:string};

const stripAccents=(s:string)=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
export const bulletinFilename=(s:BulletinStudent,classe:string,annee:string)=>{
  const clean=(v:string)=>stripAccents(v).toUpperCase().replace(/[^A-Z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"ELEVE";
  const classeClean=stripAccents(classe).replace(/[^A-Za-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"CLASSE";
  const anneeClean=String(annee||"").replace(/[^0-9]/g,"-").replace(/-+/g,"-")||"ANNEE";
  return `BULLETIN_${clean(s.nom)}_${clean(s.prenom)}_${classeClean}_${anneeClean}.pdf`;
};
export const domainForCourse=(name:string,explicit?:string)=>{
  if(explicit&&String(explicit).trim()) return String(explicit).trim();
  const n=stripAccents(name).toLowerCase();
  if(/math|arith|geom|alg|stat|calcul/.test(n)) return "Maths";
  if(/bio|science|svt|chim|phys/.test(n)) return "SVT";
  if(/info|tic|techno|spt|techn/.test(n)) return "SPT/TIC";
  if(/hist|geo|soc|env|univ|civ|morale/.test(n)) return "Univ. Soc. Env";
  if(/art|musique|dessin|sport|eps/.test(n)) return "Arts";
  if(/dev|pers|relig|phil/.test(n)) return "Dév. Pers.";
  return "Langues";
};
const DOMAIN_ORDER=["Maths","SVT","SPT/TIC","Langues","Univ. Soc. Env","Arts","Dév. Pers."];
const PERIODS=["1e P","2e P","Ex 1","3e P","4e P","Ex 2"] as const;
const mapPeriod=(p:string)=>{
  const t=stripAccents(String(p||"")).toLowerCase().replace(/\s+/g," ");
  if(/1e\s*p|1ere\s*periode|periode\s*1|trimestre\s*1|^t1$/.test(t)) return "1e P";
  if(/2e\s*p|2eme\s*periode|periode\s*2|trimestre\s*2|^t2$/.test(t)) return "2e P";
  if(/ex\s*1|examen\s*1|1er\s*examen/.test(t)) return "Ex 1";
  if(/3e\s*p|3eme\s*periode|periode\s*3|trimestre\s*3|^t3$/.test(t)) return "3e P";
  if(/4e\s*p|4eme\s*periode|periode\s*4/.test(t)) return "4e P";
  if(/ex\s*2|examen\s*2|2eme\s*examen/.test(t)) return "Ex 2";
  return null;
};
export function bulletinRowsFor(studentMatricule:string,courses:BulletinCourse[],grades:BulletinGrade[],subjects:any[]){
  return courses.map(c=>{
    const maxBase=Number(subjects?.find((s:any)=>String(s.nom||"")===String(c.nom||""))?.max||20)||20;
    const cells:Record<string,{got:number|null;max:number|null}>= {};
    (PERIODS as readonly string[]).forEach(p=>cells[p]={got:null,max:null});
    grades.filter(g=>String(g.eleve)===String(studentMatricule)&&String(g.matiere)===String(c.nom)).forEach(g=>{
      const p=mapPeriod(g.periode); if(!p) return;
      const mx=Number(g.max||maxBase)||maxBase; const scaled=(Number(g.note||0)/ (Number(g.max||mx)||mx))*mx;
      const cur=cells[p];
      if(cur.got===null){cur.got=scaled;cur.max=mx;} else {cur.got=(cur.got+scaled)/2;cur.max=mx;}
    });
    const sem=(ps:string[])=>{let got=0,max=0,has=false;ps.forEach(p=>{if(cells[p].got!==null){got+=cells[p].got!;max+=cells[p].max!;has=true;}});return{got:has?got:null,max:has?max:null};};
    const s1=sem(["1e P","2e P","Ex 1"]); const s2=sem(["3e P","4e P","Ex 2"]);
    const annualGot=(s1.got||0)+(s2.got||0); const annualMax=(s1.max||0)+(s2.max||0);
    return {course:c,domain:domainForCourse(c.nom,(c as any).domaine),maxBase,cells,s1,s2,annualGot:annualMax?annualGot:null,annualMax:annualMax||null,annualPct:annualMax?annualGot/annualMax*100:null};
  });
}
export function bulletinPercentageFor(matricule:string,courses:BulletinCourse[],grades:BulletinGrade[],subjects:any[]){
  const rows=bulletinRowsFor(matricule,courses,grades,subjects);
  const got=rows.reduce((a,r)=>a+(r.annualGot||0),0); const mx=rows.reduce((a,r)=>a+(r.annualMax||0),0);
  return mx?got/mx*100:null;
}
export function computeBulletin(props:{school:BulletinSchool;schoolCode:string;student:BulletinStudent;classe:string;annee:string;courses:BulletinCourse[];grades:BulletinGrade[];subjects:any[];peers:{matricule:string}[];sanctionsCount:number}){
  const {student,classe,annee,courses,grades,subjects}=props;
  const rows=bulletinRowsFor(student.matricule,courses,grades,subjects);
  const got=rows.reduce((a,r)=>a+(r.annualGot||0),0); const mx=rows.reduce((a,r)=>a+(r.annualMax||0),0);
  const pct=mx?got/mx*100:null;
  const s1Got=rows.reduce((a,r)=>a+(r.s1.got||0),0); const s1Max=rows.reduce((a,r)=>a+(r.s1.max||0),0);
  const s2Got=rows.reduce((a,r)=>a+(r.s2.got||0),0); const s2Max=rows.reduce((a,r)=>a+(r.s2.max||0),0);
  const pctS1=s1Max?s1Got/s1Max*100:null; const pctS2=s2Max?s2Got/s2Max*100:null;
  const peerPcts=(props.peers||[]).map(p=>({matricule:p.matricule,pct:bulletinPercentageFor(p.matricule,courses,grades,subjects)})).filter(x=>x.pct!==null) as {matricule:string;pct:number}[];
  peerPcts.sort((a,b)=>b.pct-a.pct);
  let place:number|null=null; if(pct!==null){ const idx=peerPcts.findIndex(x=>x.matricule===student.matricule); if(idx>=0){ const higher=peerPcts.slice(0,idx).filter(x=>x.pct>pct).length; place=higher+1; } }
  const failed=rows.filter(r=>r.annualPct!==null&&r.annualPct<50);
  const decision=pct===null?"":pct>=50?"Passe":pct>=35?"Repêchage":"Double";
  const application=pct===null?"":pct>=80?"Très bonne":pct>=65?"Bonne":pct>=50?"Assez bonne":pct>=35?"Faible":"Insuffisante";
  const conduite=props.sanctionsCount===0?"Bonne":props.sanctionsCount===1?"À améliorer":"Insuffisante";
  return {rows,got,mx,pct,pctS1,pctS2,s1Got,s1Max,s2Got,s2Max,place,totalInClass:peerPcts.length||props.peers.length,failed,decision,application,conduite};
}
export function bulletinPdfLines(d:ReturnType<typeof computeBulletin>,props:{school:BulletinSchool;schoolCode:string;student:BulletinStudent;classe:string;annee:string}){
  const s=props.student; const lines:string[]=[];
  lines.push("BULLETIN DE LA 7eme ANNEE CTEB - IGE/P.S./015");
  lines.push(`Ecole: ${props.school.nom||""} - ${props.school.adresse||""} - ${props.school.ville||""}`);
  lines.push(`Eleve: ${s.prenom} ${s.postnom?stripAccents(s.postnom)+" ":""}${s.nom} - Classe: ${props.classe} - Annee: ${props.annee}`);
  lines.push(`Sexe: ${s.sexe||""} - Ne(e) a: ${s.lieu||""} - Le: ${s.naissance||""}`);
  lines.push(`N MATRIC.: ${s.matricule} - N PERM: ${s.dossier||""} - Code ecole: ${props.schoolCode}`);
  lines.push("Cours | 1e P | 2e P | Ex 1 | Tot S1 | 3e P | 4e P | Ex 2 | Tot S2 | Tot G");
  d.rows.forEach(r=>{ lines.push(`${stripAccents(r.course.nom)} | ${r.cells["1e P"].got??""} | ${r.cells["2e P"].got??""} | ${r.cells["Ex 1"].got??""} | ${r.s1.got??""} | ${r.cells["3e P"].got??""} | ${r.cells["4e P"].got??""} | ${r.cells["Ex 2"].got??""} | ${r.s2.got??""} | ${r.annualGot??""}`); });
  lines.push(`Max G: ${d.mx||""} - Tot G: ${d.got||""} - Pourcentage: ${d.pct!==null?d.pct.toFixed(2)+" %":""}`);
  lines.push(`Place: ${d.place??""} / ${d.totalInClass} - Application: ${d.application} - Conduite: ${d.conduite} - Decision: ${d.decision}`);
  if(d.decision==="Repêchage"&&d.failed.length) lines.push(`Repechage en: ${d.failed.map(f=>stripAccents(f.course.nom)).join(", ")}`);
  lines.push("Sans valeur si rature. Il est interdit de reproduire ce bulletin.");
  return lines;
}
function pdfEscape(s:string){return stripAccents(s).replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)");}
export function downloadBulletinPdf(lines:string[],filename:string){
  const textLines:string[]=[]; lines.forEach(l=>{ let cur=""; l.split(" ").forEach(w=>{ const trial=cur?cur+" "+w:w; if(trial.length>95){textLines.push(cur);cur=w;} else cur=trial; }); if(cur) textLines.push(cur); });
  const content=textLines.map((l,i)=>`BT /F1 9 Tf 36 ${800-i*12} Td (${pdfEscape(l)}) Tj ET`).join("\n");
  const objs:[string][]=[] as any; const parts:string[]=[];
  parts.push("%PDF-1.4\n");
  const add=(body:string)=>{ const off=parts.join("").length; objs.push(off as any); parts.push(body); };
  add("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n");
  add("2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n");
  add(`3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >> endobj\n`);
  add(`4 0 obj << /Length ${content.length} >> stream\n${content}\nendstream endobj\n`);
  add("5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n");
  const xrefAt=parts.join("").length;
  let xref=`xref\n0 6\n0000000000 65535 f \n`; objs.forEach(o=>{ xref+=String(o).padStart(10,"0")+" 00000 n \n"; });
  xref+=`trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  const blob=new Blob([parts.join("")+xref],{type:"application/pdf"});
  const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function FlagRDC(){
  return <div aria-label="Drapeau de la République Démocratique du Congo" style={{width:64,height:42,background:"#007FFF",position:"relative",overflow:"hidden",border:"1px solid #000",flexShrink:0}}>
    <div style={{position:"absolute",left:-14,top:16,width:110,height:14,background:"#CE1126",borderTop:"3px solid #F7D117",borderBottom:"3px solid #F7D117",transform:"rotate(-33deg)"}}/>
    <div style={{position:"absolute",left:8,top:4,color:"#F7D117",fontSize:18,lineHeight:1}}>★</div>
  </div>;
}
function SealRDC(){
  return <div aria-label="Garde des Sceaux de la République Démocratique du Congo" style={{width:68,height:68,flexShrink:0}}>
    <svg viewBox="0 0 68 68" width="68" height="68" role="img" aria-label="Garde des Sceaux — Justice, Paix, Travail">
      <circle cx="34" cy="34" r="32" fill="#fff" stroke="#111" strokeWidth="1.5"/>
      <circle cx="34" cy="34" r="27" fill="none" stroke="#111" strokeWidth="0.6"/>
      <path d="M6 44 Q16 52 24 40" fill="none" stroke="#111" strokeWidth="2"/><path d="M8 46 L4 50 L9 49 Z" fill="#111"/>
      <line x1="56" y1="18" x2="62" y2="48" stroke="#111" strokeWidth="1.6"/><path d="M59 14 L62 20 L56 20 Z" fill="#111"/>
      <path d="M22 22 L26 14 L30 20 L38 14 L42 20 L46 22 L44 36 Q44 46 34 50 Q24 46 24 36 Z" fill="#F7D117" stroke="#111" strokeWidth="1"/>
      <circle cx="30" cy="30" r="1.6" fill="#111"/><circle cx="38" cy="30" r="1.6" fill="#111"/><path d="M30 38 Q34 42 38 38" fill="none" stroke="#111" strokeWidth="1"/>
      <text x="34" y="60" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#111">JUSTICE - PAIX - TRAVAIL</text>
    </svg>
  </div>;
}
export function BulletinTemplate(props:{school:BulletinSchool;schoolCode:string;student:BulletinStudent;classe:string;annee:string;courses:BulletinCourse[];grades:BulletinGrade[];subjects:any[];peers:{matricule:string}[];sanctionsCount:number}){
  const d=computeBulletin(props);
  const school=props.school; const s=props.student;
  const annee=String(props.annee||""); const m=annee.match(/(\d{4})\D+(\d{4})/);
  const anneeLabel=m?`${m[1]} - ${m[2]}`:annee||"20.. - 20..";
  const dateJour=new Date().toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"});
  const ville=school.ville||"";
  const grouped:Record<string,typeof d.rows>={}; d.rows.forEach(r=>{ (grouped[r.domain]=grouped[r.domain]||[]).push(r); });
  const domains=DOMAIN_ORDER.filter(x=>grouped[x]?.length).concat(Object.keys(grouped).filter(x=>!DOMAIN_ORDER.includes(x)));
  const compact=d.rows.length>12; const rowPad=compact?"1px 2px":"2px 2px"; const fs=compact?7:8;
  const logoInitials=String(school.logoInitials||"").trim().toUpperCase()||String(school.nom||"").split(" ").filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase()||"SM";
  const logoBg=school.logoColor==="Bleu"?"#245b8f":school.logoColor==="Rouge bordeaux"?"#7a2e1d":school.logoColor==="Or / Jaune"?"#c19a1a":school.logoColor==="Violet"?"#6a4f8e":school.logoColor==="Noir"?"#1d1d1d":"#0f4c4c";
  const logoFg=school.logoColor==="Or / Jaune"?"#1a1400":"#fff";
  const cell=(v:number|null)=>v===null?"":String(Math.round(v*100)/100).replace(".",",");
  const dotted=(v:string)=>v?String(v):"";
  return <div className="bulletin-a4" style={{width:"210mm",minHeight:"297mm",background:"#fff",color:"#000",padding:"7mm 8mm 6mm",fontFamily:"Arial, Helvetica, sans-serif",fontSize:fs,lineHeight:1.25,boxSizing:"border-box",border:"1px solid #000"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:6}}>
      <FlagRDC/>
      <div style={{textAlign:"center",flex:1}}><div style={{fontWeight:900,fontSize:10,letterSpacing:.3}}>REPUBLIQUE DEMOCRATIQUE DU CONGO</div><div style={{fontWeight:700,fontSize:8}}>MINISTERE DE L’EDUCATION NATIONALE ET NOUVELLE CITOYENNETE</div><div style={{fontWeight:700,fontSize:8}}>(MINEDU-NC)</div><div style={{fontWeight:700,fontSize:7,marginTop:2}}>INSPECTION GENERALE DE L’EDUCATION</div></div>
      <SealRDC/>
    </div>
    <div style={{textAlign:"center",marginTop:4}}><div style={{fontWeight:900,fontSize:11,border:"1.5px solid #000",display:"inline-block",padding:"2px 10px"}}>BULLETIN DE LA 7<sup>ème</sup> ANNEE CTEB — ANNEE SCOLAIRE {anneeLabel}</div><div style={{fontSize:7,marginTop:2}}>{school.nom||""}</div></div>
    <table style={{width:"100%",borderCollapse:"collapse",marginTop:5,fontSize:fs}}><tbody>
      <tr><td style={{border:"1px solid #000",padding:rowPad,width:"50%"}}><b>ELEVE :</b> {dotted(`${s.prenom||""} ${s.postnom?`${s.postnom} `:""}${s.nom||""}`.trim())||<span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:80}}>&nbsp;</span>}</td><td style={{border:"1px solid #000",padding:rowPad}}><b>N° ID. :</b> {school.docNumber||<span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:70}}>&nbsp;</span>}</td></tr>
      <tr><td style={{border:"1px solid #000",padding:rowPad}}><b>SEXE :</b> {s.sexe||<span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:40}}>&nbsp;</span>} &nbsp; <b>NE(E) A :</b> {s.lieu||<span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:60}}>&nbsp;</span>}</td><td style={{border:"1px solid #000",padding:rowPad}}><b>CODE :</b> {props.schoolCode||<span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:70}}>&nbsp;</span>}</td></tr>
      <tr><td style={{border:"1px solid #000",padding:rowPad}}><b>LE :</b> {s.naissance||<span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:70}}>&nbsp;</span>} &nbsp; <b>CLASSE :</b> {props.classe}</td><td style={{border:"1px solid #000",padding:rowPad}}><b>N° PERM :</b> {s.dossier||<span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:70}}>&nbsp;</span>}</td></tr>
      <tr><td style={{border:"1px solid #000",padding:rowPad}} colSpan={2}><b>ADRESSE DE L’ECOLE :</b> {[school.adresse,school.commune,school.ville,school.province].filter(Boolean).join(", ")||<span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:200}}>&nbsp;</span>}</td></tr>
      <tr><td style={{border:"1px solid #000",padding:rowPad}} colSpan={2}><b>N° MATRIC. :</b> {s.matricule||<span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:90}}>&nbsp;</span>}</td></tr>
    </tbody></table>
    <table style={{width:"100%",borderCollapse:"collapse",marginTop:5,fontSize:fs,textAlign:"center"}}>
      <thead><tr style={{background:"#d9d9d9"}}><th rowSpan={2} style={{border:"1px solid #000",padding:rowPad,textAlign:"left"}}>BRANCHES</th><th colSpan={7} style={{border:"1px solid #000",padding:rowPad}}>Premier Semestre</th><th colSpan={7} style={{border:"1px solid #000",padding:rowPad}}>Deuxième Semestre</th><th colSpan={2} style={{border:"1px solid #000",padding:rowPad}}>Résultats An.</th><th colSpan={2} style={{border:"1px solid #000",padding:rowPad}}>Ex. Repêch.</th></tr>
      <tr style={{background:"#d9d9d9"}}>{["Max","1e P","2e P","Max","Ex 1","Max","Tot","Max","3e P","4e P","Max","Ex 2","Max","Tot","Max","Tot G","%","SIGN."].map((h,i)=><th key={i} style={{border:"1px solid #000",padding:rowPad}}>{h}</th>)}</tr></thead>
      <tbody>
        {domains.map(dom=>{ const rows=grouped[dom]; const tot=(get:(r:any)=>number|null)=>rows.reduce((a:number,r:any)=>a+(get(r)||0),0); const has=(get:(r:any)=>number|null)=>rows.some(r=>get(r)!==null); return <React.Fragment key={dom}>
          {rows.map((r:any)=><tr key={r.course.nom}><td style={{border:"1px solid #000",padding:rowPad,textAlign:"left"}}>{r.course.nom}</td><td style={{border:"1px solid #000",padding:rowPad}}>{r.maxBase}</td><td style={{border:"1px solid #000",padding:rowPad}}>{cell(r.cells["1e P"].got)}</td><td style={{border:"1px solid #000",padding:rowPad}}>{cell(r.cells["2e P"].got)}</td><td style={{border:"1px solid #000",padding:rowPad}}>{r.cells["1e P"].got!==null||r.cells["2e P"].got!==null?(r.cells["1e P"].max||0)+(r.cells["2e P"].max||0):""}</td><td style={{border:"1px solid #000",padding:rowPad}}>{cell(r.cells["Ex 1"].got)}</td><td style={{border:"1px solid #000",padding:rowPad}}>{r.cells["Ex 1"].got!==null?r.cells["Ex 1"].max:""}</td><td style={{border:"1px solid #000",padding:rowPad}}><b>{cell(r.s1.got)}</b></td><td style={{border:"1px solid #000",padding:rowPad}}>{r.maxBase}</td><td style={{border:"1px solid #000",padding:rowPad}}>{cell(r.cells["3e P"].got)}</td><td style={{border:"1px solid #000",padding:rowPad}}>{cell(r.cells["4e P"].got)}</td><td style={{border:"1px solid #000",padding:rowPad}}>{r.cells["3e P"].got!==null||r.cells["4e P"].got!==null?(r.cells["3e P"].max||0)+(r.cells["4e P"].max||0):""}</td><td style={{border:"1px solid #000",padding:rowPad}}>{cell(r.cells["Ex 2"].got)}</td><td style={{border:"1px solid #000",padding:rowPad}}>{r.cells["Ex 2"].got!==null?r.cells["Ex 2"].max:""}</td><td style={{border:"1px solid #000",padding:rowPad}}><b>{cell(r.s2.got)}</b></td><td style={{border:"1px solid #000",padding:rowPad}}>{r.annualMax||""}</td><td style={{border:"1px solid #000",padding:rowPad}}><b>{cell(r.annualGot)}</b></td><td style={{border:"1px solid #000",padding:rowPad}}>{r.annualPct!==null?r.annualPct.toFixed(1).replace(".",",")+" %":""}</td><td style={{border:"1px solid #000",padding:rowPad}}>{r.annualPct!==null&&r.annualPct<50?"Rep.":""}</td></tr>)}
          <tr style={{background:"#efefef",fontWeight:700}}><td style={{border:"1px solid #000",padding:rowPad,textAlign:"left"}}>S. Tot — {dom}</td><td style={{border:"1px solid #000",padding:rowPad}}>{rows.reduce((a:number,r:any)=>a+r.maxBase,0)}</td><td style={{border:"1px solid #000",padding:rowPad}}>{has((r:any)=>r.cells["1e P"].got)?cell(tot((r:any)=>r.cells["1e P"].got)): ""}</td><td style={{border:"1px solid #000",padding:rowPad}}>{has((r:any)=>r.cells["2e P"].got)?cell(tot((r:any)=>r.cells["2e P"].got)): ""}</td><td style={{border:"1px solid #000",padding:rowPad}}></td><td style={{border:"1px solid #000",padding:rowPad}}>{has((r:any)=>r.cells["Ex 1"].got)?cell(tot((r:any)=>r.cells["Ex 1"].got)): ""}</td><td style={{border:"1px solid #000",padding:rowPad}}></td><td style={{border:"1px solid #000",padding:rowPad}}><b>{has((r:any)=>r.s1.got)?cell(tot((r:any)=>r.s1.got)): ""}</b></td><td style={{border:"1px solid #000",padding:rowPad}}>{rows.reduce((a:number,r:any)=>a+r.maxBase,0)}</td><td style={{border:"1px solid #000",padding:rowPad}}>{has((r:any)=>r.cells["3e P"].got)?cell(tot((r:any)=>r.cells["3e P"].got)): ""}</td><td style={{border:"1px solid #000",padding:rowPad}}>{has((r:any)=>r.cells["4e P"].got)?cell(tot((r:any)=>r.cells["4e P"].got)): ""}</td><td style={{border:"1px solid #000",padding:rowPad}}></td><td style={{border:"1px solid #000",padding:rowPad}}>{has((r:any)=>r.cells["Ex 2"].got)?cell(tot((r:any)=>r.cells["Ex 2"].got)): ""}</td><td style={{border:"1px solid #000",padding:rowPad}}></td><td style={{border:"1px solid #000",padding:rowPad}}><b>{has((r:any)=>r.s2.got)?cell(tot((r:any)=>r.s2.got)): ""}</b></td><td style={{border:"1px solid #000",padding:rowPad}}></td><td style={{border:"1px solid #000",padding:rowPad}}><b>{has((r:any)=>r.annualGot)?cell(tot((r:any)=>r.annualGot)): ""}</b></td><td style={{border:"1px solid #000",padding:rowPad}}></td><td style={{border:"1px solid #000",padding:rowPad}}></td></tr>
        </React.Fragment>; })}
        {d.rows.length===0&&<tr><td colSpan={19} style={{border:"1px solid #000",padding:6}}>Aucun cours enregistré pour cette classe. Ajoutez un cours dans « Cours » : il apparaîtra ici automatiquement.</td></tr>}
      </tbody>
    </table>
    <table style={{width:"100%",borderCollapse:"collapse",marginTop:5,fontSize:fs}}><tbody>
      <tr><td style={{border:"1px solid #000",padding:rowPad}}><b>Max G :</b> {d.mx||""}</td><td style={{border:"1px solid #000",padding:rowPad}}><b>Tot G :</b> {d.got||""}</td><td style={{border:"1px solid #000",padding:rowPad}}><b>Pourcentage :</b> {d.pct!==null?d.pct.toFixed(2).replace(".",",")+" %":""}</td><td style={{border:"1px solid #000",padding:rowPad}}><b>Place :</b> {d.place!==null?`${d.place}e / ${d.totalInClass}`:""}</td></tr>
      <tr><td style={{border:"1px solid #000",padding:rowPad}} colSpan={2}><b>Application :</b> {d.application}</td><td style={{border:"1px solid #000",padding:rowPad}} colSpan={2}><b>Conduite :</b> {d.conduite}</td></tr>
      <tr><td style={{border:"1px solid #000",padding:rowPad}} colSpan={4}><b>Signature :</b> <span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:160}}>&nbsp;</span></td></tr>
      <tr><td style={{border:"1px solid #000",padding:rowPad}} colSpan={4}><b>Décision :</b> {d.decision?`${d.decision} — ${d.decision==="Passe"?"Passe de classe":d.decision==="Double"?"Double": "Repêchage"}`:""} {d.decision==="Repêchage"&&d.failed.length?<span> — L’élève ne pourra passer en classe supérieure s’il n’a subi avec succès un examen de repêchage en {d.failed.map(f=>f.course.nom).join(", ")}.</span>:null}</td></tr>
    </tbody></table>
    <div style={{display:"flex",justifyContent:"space-between",gap:8,marginTop:6,fontSize:fs}}>
      <div style={{flex:1}}><div>Fait à {ville||<span style={{borderBottom:"1px dotted #000",display:"inline-block",minWidth:80}}>&nbsp;</span>}, le {dateJour}</div><div style={{marginTop:14}}><b>Signature élève</b><div style={{borderBottom:"1px dotted #000",height:22}}>&nbsp;</div></div></div>
      <div style={{flex:1,textAlign:"center"}}><div><b>Sceau de l’école</b></div><div style={{display:"inline-grid",placeItems:"center",width:56,height:56,background:logoBg,color:logoFg,fontWeight:900,fontSize:16,borderRadius:school.logoShape==="Rond"?"50%":"18%",marginTop:4}}>{logoInitials}</div><div style={{fontSize:6}}>{school.nom||""}</div></div>
      <div style={{flex:1,textAlign:"right"}}><div><b>Le Chef d’Etablissement</b></div><div>{school.directeur||""}</div><div style={{borderBottom:"1px dotted #000",height:22,marginTop:8}}>&nbsp;</div><div style={{fontSize:6}}>Signature</div></div>
    </div>
    <div style={{textAlign:"center",fontSize:6.5,marginTop:6,borderTop:"1px solid #000",paddingTop:3}}>IGE/P.S./015 — Ce bulletin n’a aucune valeur s’il est raturé ou surchargé. Il est interdit de le reproduire sans autorisation.</div>
  </div>;
}
export default BulletinTemplate;
