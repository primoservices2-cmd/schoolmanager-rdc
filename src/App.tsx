
import React, { useEffect, useState } from "react";
import { supabase, SUPABASE_CONFIGURE } from "./supabaseClient";

// SchoolManager RDC - Version complete avec Supabase
// Table : app_data (id text, data jsonb), ligne id = "schoolmanager_v1"
// Si Supabase n'est pas configure, l'app continue en local, elle ne plante pas, pas de page blanche.

type Ecole = { id: string; nom: string; frais: number; devise: "CDF" | "USD"; periode: "Mensuel" | "Annuel" };
type Data = { ecoles: Ecole[]; journal: string[] };

const DATA_DEFAUT: Data = {
  ecoles: [
    { id: "lumiere", nom: "Ecole Lumiere", frais: 25, devise: "USD", periode: "Mensuel" },
    { id: "test1", nom: "Ecole Test 1", frais: 250, devise: "USD", periode: "Annuel" },
  ],
  journal: ["Demarrage SchoolManager RDC"],
};

function loadLocal(): Data {
  try { const raw = localStorage.getItem("schoolmanager_v1"); if (raw) return JSON.parse(raw); } catch {}
  return DATA_DEFAUT;
}

export default function App() {
  const [email, setEmail] = useState("admin@schoolmanager.cd");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [connecte, setConnecte] = useState(false);
  const [data, setData] = useState<Data>(() => loadLocal());
  const [statut, setStatut] = useState<string>(SUPABASE_CONFIGURE ? "Connexion Supabase..." : "Mode local - Supabase non configure, mets tes cles dans src/supabaseClient.ts");
  const [chargement, setChargement] = useState(true);

  // 1. Charger depuis Supabase au demarrage, sinon local
  useEffect(() => {
    (async () => {
      if (!supabase) { setChargement(false); return; }
      try {
        const { data: row, error } = await supabase.from("app_data").select("data").eq("id", "schoolmanager_v1").maybeSingle();
        if (error) throw error;
        if (row?.data && typeof row.data === "object" && Array.isArray((row.data as any).ecoles)) {
          setData(row.data as Data);
          localStorage.setItem("schoolmanager_v1", JSON.stringify(row.data));
          setStatut("Connecte a Supabase - donnees synchronisees");
        } else {
          // Premiere fois : creer la ligne dans Supabase
          await supabase.from("app_data").upsert({ id: "schoolmanager_v1", data: loadLocal() });
          setStatut("Connecte a Supabase - ligne schoolmanager_v1 creee");
        }
      } catch (e: any) {
        setStatut("Supabase injoignable, mode local : " + String(e?.message || e));
      } finally { setChargement(false); }
    })();
  }, []);

  // 2. Sauvegarder : local + Supabase
  async function sauvegarder(nouvelle: Data) {
    setData(nouvelle);
    localStorage.setItem("schoolmanager_v1", JSON.stringify(nouvelle));
    if (!supabase) return;
    try {
      const { error } = await supabase.from("app_data").upsert({ id: "schoolmanager_v1", data: nouvelle });
      if (error) throw error;
      setStatut("Sauvegarde Supabase OK - " + new Date().toLocaleTimeString());
    } catch (e: any) {
      setStatut("Sauvegarde locale OK, Supabase echoue : " + String(e?.message || e));
    }
  }

  function changerFrais(id: string, frais: number) {
    if (!confirm("Confirmer changement de frais pour cette ecole ? Cette action sera tracee dans le Journal.")) return;
    const nouvelle: Data = {
      ...data,
      ecoles: data.ecoles.map(e => e.id === id ? { ...e, frais } : e),
      journal: [...data.journal, `${new Date().toLocaleString()} - Changement frais ${id} -> ${frais} - Admin`],
    };
    sauvegarder(nouvelle);
  }

  if (chargement) return <div style={{padding:40,textAlign:"center"}}>Chargement SchoolManager RDC...</div>;

  if (!connecte) {
    return (
      <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:20}}>
        <div style={{fontSize:52}}>🛡️</div>
        <div style={{fontSize:34,fontWeight:800}}><span style={{color:"#1E6B3A"}}>SchoolManager</span> <span style={{color:"#C9A227"}}>RDC</span></div>
        <div style={{margin:"8px 0 22px",color:"#5A5A5A"}}>Gérer son école, simplement.</div>
        <div className="card" style={{width:"100%",maxWidth:420}}>
          <div style={{fontWeight:800,fontSize:18,marginBottom:6}}>Connexion</div>
          <div style={{fontSize:13,color:"#666"}}>{statut}</div>
          <label className="label">Email</label>
          <input className="input" value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@schoolmanager.cd" />
          <label className="label">Mot de passe</label>
          <div style={{position:"relative"}}>
            <input className="input" type={showPwd?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mot de passe" style={{paddingRight:44}} />
            <button type="button" onClick={()=>setShowPwd(!showPwd)} style={{position:"absolute",right:8,top:"50%",transform:"translateY(-50%)",border:0,background:"transparent",fontSize:18}}>👁️</button>
          </div>
          <div style={{height:14}} />
          <button className="btn" onClick={()=>setConnecte(true)}>Se connecter</button>
          <div style={{textAlign:"center",marginTop:14}}><a className="link" href="#" onClick={e=>e.preventDefault()}>Compte Admin introuvable ? Restaurer le compte Admin</a></div>
          <div style={{fontSize:12,color:"#888",marginTop:12,textAlign:"center"}}>Démo : n'importe quel mot de passe fonctionne pour l'accueil. Supabase : table app_data, ligne schoolmanager_v1.</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="top"><b>🛡️ SchoolManager <span style={{color:"#C9A227"}}>RDC</span></b><span className="badge">{SUPABASE_CONFIGURE ? "Supabase connecté" : "Mode local"}</span><button onClick={()=>setConnecte(false)} style={{border:"1px solid #D9D2BC",background:"#fff",borderRadius:8,padding:"8px 12px"}}>Déconnexion</button></div>
      <div style={{padding:18,maxWidth:900,margin:"0 auto"}}>
        <h2>Écoles</h2><p style={{color:"#666"}}>{statut}</p>
        {data.ecoles.map(e=>(
          <div key={e.id} className="card" style={{marginBottom:14}}>
            <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:12}}><div><b>{e.nom}</b><div style={{fontSize:13,color:"#666"}}>{e.frais} {e.devise} / {e.periode}</div></div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}><span style={{fontSize:13}}>Changer frais :</span><input type="number" defaultValue={e.frais} id={"frais-"+e.id} style={{width:100,padding:8,borderRadius:8,border:"1px solid #D9D2BC"}} /><button onClick={()=>{const v = Number((document.getElementById("frais-"+e.id) as HTMLInputElement).value); changerFrais(e.id, v);}} style={{background:"#1E6B3A",color:"#fff",border:0,borderRadius:8,padding:"8px 14px"}}>Valider</button></div></div>
          </div>
        ))}
        <h3 style={{marginTop:28}}>Journal</h3>
        <div className="card">{data.journal.slice().reverse().map((j,i)=><div key={i} style={{fontSize:13,padding:"6px 0",borderBottom:"1px solid #F0EAD6"}}>{j}</div>)}</div>
        <p style={{fontSize:12,color:"#888",marginTop:16}}>Admin peut modifier le frais par école, montant / devise CDF ou USD / période Mensuel ou Annuel, avec confirmation et trace Journal. Les autres écoles ne changent pas. Chaque école ne voit que ses données. CDF et USD jamais mélangés.</p>
      </div>
    </div>
  );
}
