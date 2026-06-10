"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  FaSync, FaArrowLeft, FaSearch, FaTimes,
  FaFilePdf, FaImage, FaTrashAlt, FaCommentDollar,
  FaNewspaper, FaEnvelope, FaEdit, FaPlus,
  FaClock, FaUsers, FaChartLine, FaBriefcase,
  FaMapMarkerAlt, FaPhone, FaStar, FaVideo,
  FaEnvelope as FaEnvelopeIcon, FaMapMarkerAlt as FaMapIcon,
  FaFileAlt, FaChalkboardTeacher, FaPodcast, FaSpinner,
  FaChartBar, FaChartPie, FaFilter, FaDownload, FaBalanceScale,
  FaCheckSquare, FaSquare, FaMedal,
} from "react-icons/fa";

const BASE = "http://localhost:3001";
const FASTAPI_BASE = "http://localhost:8001";

type Tab =
  | "dashboard"
  | "utilisateurs"
  | "demandes"
  | "proposition"
  | "temoignages"
  | "contacts"
  | "contenu_accueil"
  | "services";

const C = {
  teal: "#00BFA5", tealD: "#00897B", tealL: "#E0F2F1",
  orange: "#FF7043", orangeL: "#FFF3E0",
  blue: "#1565C0", blueL: "#E3F2FD", blueM: "#1E88E5",
  green: "#2E7D32", greenL: "#E8F5E9", greenM: "#43A047",
  amber: "#F59E0B", amberL: "#FFF8E1",
  red: "#E53935", redL: "#FFEBEE",
  purple: "#6D28D9", purpleL: "#EDE9FE",
  cyan: "#0097A7", cyanL: "#E0F7FA",
  sidebar: "#1B3A4B",
  bg: "#F0F4F8", white: "#FFFFFF",
  text: "#1A2B3C", textSub: "#607080", border: "#DDE3EA",
};

const VILLE_KEYWORDS = [
  { name: "Tunis", keys: ["tunis","la marsa","ariana","ben arous","manouba","carthage","sidi bou"] },
  { name: "Sfax", keys: ["sfax"] },
  { name: "Sousse", keys: ["sousse","monastir","mahdia"] },
  { name: "Bizerte", keys: ["bizerte"] },
  { name: "Nabeul", keys: ["nabeul","hammamet"] },
  { name: "Gabes", keys: ["gabes","gabès"] },
  { name: "Kairouan", keys: ["kairouan"] },
  { name: "Gafsa", keys: ["gafsa"] },
  { name: "Autre", keys: [] },
];

const SERVICE_LABELS: Record<string, string> = {
  "consulting": "Consulting",
  "audit-sur-site": "Audit sur site",
  "nos-plateformes": "Nos plateformes",
  "formation-sur-mesure": "Formation sur mesure",
  "formation-existante": "Formation existante",
  "formations": "Formation existante",
  "formation": "Formation existante",
  "personnalise": "Consulting",
};

function getServiceLabel(service: string): string {
  return SERVICE_LABELS[service] || service;
}

function detectVille(loc: string): string {
  if (!loc) return "Autre";
  const l = loc.toLowerCase();
  for (const v of VILLE_KEYWORDS) {
    if (v.keys.some(k => l.includes(k))) return v.name;
  }
  return "Autre";
}

let chartJsLoaded = false;
let chartJsPromise: Promise<void> | null = null;
function loadChartJs(): Promise<void> {
  if (chartJsLoaded) return Promise.resolve();
  if (chartJsPromise) return chartJsPromise;
  chartJsPromise = new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js";
    s.onload = () => { chartJsLoaded = true; resolve(); };
    document.head.appendChild(s);
  });
  return chartJsPromise;
}

function StatusBadge({ statut }: { statut: string }) {
  const map: Record<string,any> = {
    valide:{bg:C.greenL,color:C.green,label:"Validé"},
    en_attente:{bg:C.amberL,color:"#92400E",label:"En attente"},
    en_attente_verification:{bg:C.blueL,color:"#1D4ED8",label:"Email à confirmer"},
    notifie_experts:{bg:C.blueL,color:C.blue,label:"Experts notifiés"},
    devis_envoye:{bg:"#FFF3E0",color:"#E65100",label:"Devis envoyé"},
    refuse:{bg:C.redL,color:C.red,label:"Refusé"},
    refusé:{bg:C.redL,color:C.red,label:"Refusé"},
    publie:{bg:C.greenL,color:C.green,label:"Publié"},
    brouillon:{bg:C.amberL,color:"#92400E",label:"Brouillon"},
    envoye:{bg:C.greenL,color:C.green,label:"Envoyé"},
    archive:{bg:"#F1F5F9",color:C.textSub,label:"Archivé"},
    acceptee:{bg:C.greenL,color:C.green,label:"Acceptée"},
    en_cours:{bg:C.blueL,color:C.blue,label:"En cours"},
    terminee:{bg:C.tealL,color:C.tealD,label:"Terminée"},
    refusee:{bg:C.redL,color:C.red,label:"Refusée"},
    planifie:{bg:C.blueL,color:C.blue,label:"Planifié"},
  };
  const s = map[statut]||{bg:"#F1F5F9",color:C.textSub,label:statut};
  return <span style={{ background:s.bg, color:s.color, borderRadius:99, padding:"3px 10px", fontSize:11, fontWeight:700, whiteSpace:"nowrap" }}>{s.label}</span>;
}

function Avatar({ prenom, nom, photo, size = 34, color = C.teal, online }: any) {
  // Si une photo est fournie, on l'affiche
  if (photo) {
    return (
      <div style={{ position: "relative", display: "inline-block" }}>
        <img
          src={photo}
          alt={`${prenom} ${nom}`}
          style={{
            width: size,
            height: size,
            borderRadius: "50%",
            objectFit: "cover",
            border: `2px solid ${color}40`,
          }}
          onError={(e) => {
            e.currentTarget.style.display = "none";
            const fallback = e.currentTarget.nextSibling as HTMLElement;
            if (fallback) fallback.style.display = "flex";
          }}
        />
        <div
          style={{
            width: size,
            height: size,
            borderRadius: "50%",
            background: `${color}18`,
            border: `2px solid ${color}40`,
            display: "none",
            alignItems: "center",
            justifyContent: "center",
            color,
            fontWeight: 800,
            fontSize: size * 0.38,
            position: "absolute",
            top: 0,
            left: 0,
          }}
        >
          {(prenom?.[0] || "?")}{(nom?.[0] || "")}
        </div>
        {online !== undefined && (
          <div style={{ position: "absolute", bottom: 0, right: 0, width: size * 0.3, height: size * 0.3, borderRadius: "50%", background: online ? "#10B981" : "#EF4444", border: "2px solid white" }} />
        )}
      </div>
    );
  }

  // Sinon affichage par défaut (initiales)
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <div style={{ width: size, height: size, borderRadius: "50%", background: `${color}18`, border: `2px solid ${color}40`, display: "flex", alignItems: "center", justifyContent: "center", color, fontWeight: 800, fontSize: size * 0.38, flexShrink: 0 }}>
        {(prenom?.[0] || "?")}{(nom?.[0] || "")}
      </div>
      {online !== undefined && <div style={{ position: "absolute", bottom: 0, right: 0, width: size * 0.3, height: size * 0.3, borderRadius: "50%", background: online ? "#10B981" : "#EF4444", border: "2px solid white" }} />}
    </div>
  );
}
function HField({ label, cle, type="text", rows=0, hf, setHF, placeholder="" }: any) {
  return (
    <div style={{ marginBottom:12 }}>
      <label style={{ fontSize:10.5, fontWeight:700, color:C.textSub, textTransform:"uppercase", letterSpacing:"1px", display:"block", marginBottom:5 }}>{label}</label>
      {rows>0 ? <textarea className="inp" rows={rows} value={hf(cle)} onChange={(e:any)=>setHF(cle,e.target.value)} placeholder={placeholder} style={{ resize:"vertical" }} />
        : <input type={type} className="inp" value={hf(cle)} onChange={(e:any)=>setHF(cle,e.target.value)} placeholder={placeholder} />}
    </div>
  );
}

const SERVICE_FILTERS = [
  { key: "all", label: "Tous les services" },
  { key: "consulting", label: "Consulting" },
  { key: "audit-sur-site", label: "Audit sur site" },
  { key: "nos-plateformes", label: "Nos plateformes" },
  { key: "formation-sur-mesure", label: "Formation sur mesure" },
  { key: "formation-existante", label: "Formation existante" },
];

function normalizeService(service: string): string {
  if (!service) return "";
  const s = service.toLowerCase().trim();
  if (s === "formations" || s === "formation" || s === "formation-existante") return "formation-existante";
  if (s === "formation-sur-mesure" || s === "formation_sur_mesure" || s === "formation sur mesure" || s.includes("sur mesure") || s.includes("personnalisé") || s === "formation_personnalisee") return "formation-sur-mesure";
  if (s === "personnalise") return "consulting";
  return s;
}

function KpiCard({ label, value, sub, color, textColor, onClick }: any) {
  const [hov, setHov] = useState(false);
  const finalColor = color || "#6D28D9";
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      onClick={onClick}
      style={{
        background: hov ? `${finalColor}DD` : finalColor,
        borderRadius: 16, padding: "20px 22px",
        cursor: onClick ? "pointer" : "default",
        transition: "all .2s ease",
        boxShadow: hov ? `0 12px 32px ${finalColor}55` : `0 4px 16px ${finalColor}40`,
        transform: hov ? "translateY(-2px)" : "none",
      }}
    >
      <div style={{ fontSize: 11.5, color: "rgba(255,255,255,.8)", fontWeight: 600, letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: 12 }}>{label}</div>
      <div style={{ fontSize: 34, fontWeight: 900, color: "#fff", letterSpacing: "-1.5px", lineHeight: 1.1 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, fontWeight: 500, marginTop: 8, color: "rgba(255,255,255,.7)" }}>{sub}</div>}
    </div>
  );
}

function DataTable({ title, columns, data, renderRow, filters, searchKeys, actions, emptyText }: any) {
  const [search, setSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState<Record<string,string>>({});
  const [sortCol, setSortCol] = useState("");
  const [sortDir, setSortDir] = useState<"asc"|"desc">("asc");
  const [page, setPage] = useState(1);
  const perPage = 8;

  const filtered = data.filter((row:any) => {
    const q = search.toLowerCase();
    const searchOk = !q||searchKeys.some((k:string)=>String(k.split(".").reduce((o:any,p:string)=>o?.[p],row)||"").toLowerCase().includes(q));
    const filterOk = Object.entries(activeFilters).every(([k,v])=>!v||String(k.split(".").reduce((o:any,p:string)=>o?.[p],row)||"")===v);
    return searchOk&&filterOk;
  });

  const sorted = [...filtered].sort((a,b)=>{
    if(!sortCol) return 0;
    const va=sortCol.split(".").reduce((o:any,p:string)=>o?.[p],a)||"";
    const vb=sortCol.split(".").reduce((o:any,p:string)=>o?.[p],b)||"";
    return String(va).localeCompare(String(vb))*(sortDir==="asc"?1:-1);
  });

  const totalPages = Math.ceil(sorted.length/perPage);
  const paged = sorted.slice((page-1)*perPage,page*perPage);

  return (
    <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:20, overflow:"hidden", boxShadow:"0 2px 8px rgba(0,0,0,.04)" }}>
      <div style={{ padding:"16px 24px", borderBottom:`1px solid ${C.border}`, background:"#FAFCFE", display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, flexWrap:"wrap" }}>
        <div>
          <div style={{ fontWeight:700, fontSize:15, color:C.text }}>{title}</div>
          <div style={{ fontSize:12, color:C.textSub, marginTop:4 }}>{filtered.length} résultat{filtered.length>1?"s":""} sur {data.length}</div>
        </div>
        <div style={{ display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
          <div style={{ position:"relative" }}>
            <FaSearch style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:C.textSub, fontSize:12 }} />
            <input value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Rechercher..."
              style={{ paddingLeft:36, paddingRight:14, paddingTop:8, paddingBottom:8, border:`1px solid ${C.border}`, borderRadius:10, fontSize:13, fontFamily:"inherit", outline:"none", width:200, color:C.text, background:C.white }}
              onFocus={e=>e.currentTarget.style.borderColor=C.teal} onBlur={e=>e.currentTarget.style.borderColor=C.border} />
          </div>
          {filters?.map((f:any)=>(
            <select key={f.key} value={activeFilters[f.key]||""} onChange={e=>{setActiveFilters(prev=>({...prev,[f.key]:e.target.value}));setPage(1);}}
              style={{ padding:"8px 12px", border:`1px solid ${activeFilters[f.key]?C.teal:C.border}`, borderRadius:10, fontSize:12.5, fontFamily:"inherit", outline:"none", cursor:"pointer", background:activeFilters[f.key]?C.tealL:C.white, color:C.text }}>
              <option value="">{f.label}</option>
              {f.options.map((o:any)=><option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
          {Object.values(activeFilters).some(v=>v)&&(
            <button onClick={()=>{setActiveFilters({});setSearch("");}} style={{ padding:"6px 12px", border:`1px solid ${C.red}30`, borderRadius:10, background:C.redL, color:C.red, fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", gap:6 }}>
              <FaTimes size={10} /> Reset
            </button>
          )}
          {actions}
        </div>
      </div>
      <div style={{ overflowX:"auto" }}>
        <table style={{ width:"100%", borderCollapse:"collapse" }}>
          <thead>
            <tr style={{ background:"#F8FAFC" }}>
              {columns.map((col:any)=>{
                const isSorted=sortCol===col.key;
                return (
                  <th key={col.key} onClick={()=>{if(col.sortable){setSortDir(isSorted&&sortDir==="asc"?"desc":"asc");setSortCol(col.key);}}}
                    style={{ textAlign:"left", padding:"12px 20px", fontSize:11, fontWeight:700, color:isSorted?C.teal:C.textSub, textTransform:"uppercase", letterSpacing:"0.8px", borderBottom:`1px solid ${C.border}`, cursor:col.sortable?"pointer":"default", whiteSpace:"nowrap", userSelect:"none" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                      {col.label}
                      {col.sortable&&<span style={{ color:isSorted?C.teal:"#CBD5E1", fontSize:9 }}>{isSorted?(sortDir==="asc"?"▲":"▼"):"⇅"}</span>}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {paged.length===0 ? (
              <tr><td colSpan={columns.length} style={{ textAlign:"center", padding:"56px 0", color:C.textSub, fontSize:13 }}>{emptyText||"Aucune donnée"}</td></tr>
            ) : (
              paged.map((row:any,i:number)=>renderRow(row,i))
            )}
          </tbody>
        </table>
      </div>
      {totalPages>1&&(
        <div style={{ padding:"12px 20px", borderTop:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"space-between", background:"#FAFCFE" }}>
          <span style={{ fontSize:12, color:C.textSub }}>Page {page} / {totalPages}</span>
          <div style={{ display:"flex", gap:6 }}>
            <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} style={{ padding:"6px 12px", border:`1px solid ${C.border}`, borderRadius:8, background:page===1?"#F8FAFC":C.white, color:page===1?"#CBD5E1":C.text, cursor:page===1?"not-allowed":"pointer", fontSize:12.5, fontFamily:"inherit" }}>←</button>
            {Array.from({length:Math.min(5,totalPages)},(_,i)=>{
              let p = Math.max(1, Math.min(totalPages - Math.floor(5/2), page - Math.floor(5/2)) + i);
              if (p <= totalPages) {
                return <button key={p} onClick={()=>setPage(p)} style={{ padding:"6px 11px", border:`1px solid ${p===page?C.teal:C.border}`, borderRadius:8, background:p===page?C.teal:C.white, color:p===page?"#fff":C.text, cursor:"pointer", fontSize:12.5, fontFamily:"inherit", fontWeight:p===page?600:400 }}>{p}</button>;
              }
              return null;
            })}
            <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} style={{ padding:"6px 12px", border:`1px solid ${C.border}`, borderRadius:8, background:page===totalPages?"#F8FAFC":C.white, color:page===totalPages?"#CBD5E1":C.text, cursor:page===totalPages?"not-allowed":"pointer", fontSize:12.5, fontFamily:"inherit" }}>→</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ChartCanvas({ id, height=200 }: { id:string; height?:number }) {
  return <div style={{ position:"relative", width:"100%", height }}><canvas id={id} style={{ width:"100%", height:"100%" }} /></div>;
}

function FilterableBarChart({ title, data, filterOptions, onFilterChange, activeFilter, xKey, yKey, color, id }: any) {
  const [chart, setChart] = useState<any>(null);

  useEffect(() => {
    const initChart = async () => {
      await loadChartJs();
      const CJS = (window as any).Chart;
      if (!CJS) return;
      if (chart) chart.destroy();
      const canvas = document.getElementById(id) as HTMLCanvasElement;
      if (canvas) {
        const newChart = new CJS(canvas, {
          type: "bar",
          data: {
            labels: data.map((d: any) => d[xKey]),
            datasets: [{ label: title, data: data.map((d: any) => d[yKey]), backgroundColor: color || C.teal, borderRadius: 6, borderSkipped: false, barPercentage: 0.7, categoryPercentage: 0.8 }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1E293B", titleColor: "#fff", bodyColor: "#CBD5E1", padding: 10, cornerRadius: 8 } },
            scales: {
              x: { grid: { display: false }, ticks: { font: { size: 11 }, maxRotation: 45, minRotation: 45 } },
              y: { grid: { color: "#E2E8F0", drawBorder: false }, ticks: { font: { size: 10 }, stepSize: 1, beginAtZero: true } }
            }
          }
        });
        setChart(newChart);
      }
    };
    initChart();
    return () => { if (chart) chart.destroy(); };
  }, [data, id, title, xKey, yKey, color]);

  return (
    <div style={{ background: C.white, borderRadius: 20, border: `1px solid ${C.border}`, padding: "20px 24px", boxShadow: "0 2px 8px rgba(0,0,0,.04)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: C.text }}>{title}</div>
          <div style={{ fontSize: 12, color: C.textSub, marginTop: 4 }}>{data.reduce((sum: number, d: any) => sum + d[yKey], 0)} au total</div>
        </div>
        {filterOptions && filterOptions.length > 0 && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <FaFilter size={12} color={C.textSub} />
            <select value={activeFilter} onChange={(e) => onFilterChange(e.target.value)}
              style={{ padding: "6px 12px", border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 12.5, fontFamily: "inherit", background: C.white, cursor: "pointer" }}>
              {filterOptions.map((opt: any) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </div>
        )}
      </div>
      <ChartCanvas id={id} height={260} />
    </div>
  );
}

// ===================== DASHBOARD =====================

function BIDashboardView({ experts, startups, temoignages, demandes, formations, podcasts, articles, setTab, isOnline }: any) {
  const [expertVilleSelections, setExpertVilleSelections] = useState<string[]>([]);
  const [startupVilleSelections, setStartupVilleSelections] = useState<string[]>([]);
  const chartRefs = useRef<Record<string, any>>({});

  // Indicateurs
  const expertValides = experts.filter((e: any) => e.statut === "valide").length;
  const startupValides = startups.filter((s: any) => s.statut === "valide").length;
  const enAttente = [...experts, ...startups].filter((x: any) => x.statut === "en_attente").length;
  const temosPublies = temoignages.filter((t: any) => t.statut === "valide");
  const avgNote = temosPublies.length > 0 ? temosPublies.reduce((s: number, t: any) => s + (t.note || 5), 0) / temosPublies.length : 0;
  const satPct = avgNote ? Math.round(avgNote / 5 * 100) : 0;

  // Regroupements
  const getAllExpertsByVille = () => {
    const map: Record<string, number> = {};
    experts.forEach((e: any) => { const v = detectVille(e.localisation || ""); map[v] = (map[v] || 0) + 1; });
    return Object.entries(map).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([ville, count]) => ({ ville, count }));
  };
  const getAllExpertsByDomaine = () => {
    const map: Record<string, number> = {};
    experts.forEach((e: any) => { if (e.domaine) map[e.domaine] = (map[e.domaine] || 0) + 1; });
    return Object.entries(map).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([domaine, count]) => ({ domaine, count }));
  };
  const getAllStartupsByVille = () => {
    const map: Record<string, number> = {};
    startups.forEach((s: any) => { const v = detectVille(s.localisation || s.user?.localisation || ""); map[v] = (map[v] || 0) + 1; });
    return Object.entries(map).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([ville, count]) => ({ ville, count }));
  };
  const getAllStartupsBySecteur = () => {
    const map: Record<string, number> = {};
    startups.forEach((s: any) => { if (s.secteur) map[s.secteur] = (map[s.secteur] || 0) + 1; });
    return Object.entries(map).sort((a, b) => (b[1] as number) - (a[1] as number)).slice(0, 10).map(([secteur, count]) => ({ secteur, count }));
  };
  const getServicesDemandes = () => {
    const map: Record<string, number> = {};
    demandes.forEach((d: any) => { const k = getServiceLabel(d.service || "Autre"); map[k] = (map[k] || 0) + 1; });
    return Object.entries(map).sort((a, b) => (b[1] as number) - (a[1] as number)).slice(0, 6).map(([service, count]) => ({ service, count }));
  };

  const expertVilleDataFull = getAllExpertsByVille();
  const expertVilleFiltered = expertVilleSelections.length === 0 ? expertVilleDataFull : expertVilleDataFull.filter(item => expertVilleSelections.includes(item.ville));
  const expertDomaineDataFull = getAllExpertsByDomaine();
  const startupVilleDataFull = getAllStartupsByVille();
  const startupVilleFiltered = startupVilleSelections.length === 0 ? startupVilleDataFull : startupVilleDataFull.filter(item => startupVilleSelections.includes(item.ville));
  const startupSecteurDataFull = getAllStartupsBySecteur();
  const servicesDataRaw = getServicesDemandes();

  const SERVICE_COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4", "#F97316", "#14B8A6", "#6366F1", "#D946EF", "#84CC16"];
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<string>("all");
  const servicesData = selectedServiceFilter === "all" ? servicesDataRaw : servicesDataRaw.filter(item => item.service === selectedServiceFilter);
  const serviceBackgroundColors = servicesData.map((_, idx) => {
    if (selectedServiceFilter !== "all") return SERVICE_COLORS[0];
    const originalIndex = servicesDataRaw.findIndex(s => s.service === _.service);
    return SERVICE_COLORS[originalIndex % SERVICE_COLORS.length];
  });

  // Graphique des services (vertical)
  useEffect(() => {
    const init = async () => {
      await loadChartJs();
      const CJS = (window as any).Chart;
      if (!CJS) return;
      if (chartRefs.current["services-chart"]) chartRefs.current["services-chart"].destroy();
      const canvas = document.getElementById("services-bar-chart") as HTMLCanvasElement;
      if (canvas) {
        chartRefs.current["services-chart"] = new CJS(canvas, {
          type: "bar", // vertical
          data: {
            labels: servicesData.map(d => d.service),
            datasets: [{ label: "Nombre de demandes", data: servicesData.map(d => d.count), backgroundColor: serviceBackgroundColors, borderRadius: 6, barPercentage: 0.65 }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1E293B", callbacks: { label: (ctx: any) => ` ${ctx.raw} demande(s)` } } },
            scales: {
              y: { beginAtZero: true, stepSize: 1, grid: { color: "#F1F5F9" }, ticks: { stepSize: 1, font: { size: 11 } } },
              x: { grid: { display: false }, ticks: { font: { size: 11 }, maxRotation: 45, minRotation: 45 } }
            }
          }
        });
      }
    };
    init();
    return () => { if (chartRefs.current["services-chart"]) chartRefs.current["services-chart"].destroy(); };
  }, [servicesData, serviceBackgroundColors]);

  // Graphique doughnut startups par secteur
  useEffect(() => {
    const init = async () => {
      await loadChartJs();
      const CJS = (window as any).Chart;
      if (!CJS) return;
      if (chartRefs.current["startups-secteur-pie"]) chartRefs.current["startups-secteur-pie"].destroy();
      const canvas = document.getElementById("startups-secteur-pie") as HTMLCanvasElement;
      if (!canvas || startupSecteurDataFull.length === 0) return;
      chartRefs.current["startups-secteur-pie"] = new CJS(canvas, {
        type: "doughnut",
        data: {
          labels: startupSecteurDataFull.map(d => d.secteur),
          datasets: [{
            data: startupSecteurDataFull.map(d => d.count),
            backgroundColor: ["#2563EB","#059669","#D97706","#7C3AED","#DB2777","#0891B2","#EA580C","#16A34A","#9333EA","#0E7490"],
            borderWidth: 2, borderColor: "#FFFFFF", hoverOffset: 8,
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: "62%", plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1E293B", callbacks: { label: (ctx: any) => { const total = ctx.dataset.data.reduce((a: number, b: number) => a + b, 0); const pct = total > 0 ? Math.round(ctx.raw / total * 100) : 0; return ` ${ctx.label} : ${ctx.raw} (${pct}%)`; } } } } }
      });
    };
    init();
    return () => { if (chartRefs.current["startups-secteur-pie"]) chartRefs.current["startups-secteur-pie"].destroy(); };
  }, [startups]);

  // Graphique doughnut experts par domaine
  useEffect(() => {
    const init = async () => {
      await loadChartJs();
      const CJS = (window as any).Chart;
      if (!CJS) return;
      if (chartRefs.current["experts-domaine-pie"]) chartRefs.current["experts-domaine-pie"].destroy();
      const canvas = document.getElementById("experts-domaine-pie") as HTMLCanvasElement;
      if (!canvas || expertDomaineDataFull.length === 0) return;
      chartRefs.current["experts-domaine-pie"] = new CJS(canvas, {
        type: "doughnut",
        data: {
          labels: expertDomaineDataFull.map(d => d.domaine),
          datasets: [{
            data: expertDomaineDataFull.map(d => d.count),
            backgroundColor: ["#2563EB","#059669","#D97706","#7C3AED","#DB2777","#0891B2","#EA580C","#16A34A","#9333EA","#0E7490"],
            borderWidth: 2, borderColor: "#FFFFFF", hoverOffset: 8,
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: "62%", plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1E293B", callbacks: { label: (ctx: any) => { const total = ctx.dataset.data.reduce((a: number, b: number) => a + b, 0); const pct = total > 0 ? Math.round(ctx.raw / total * 100) : 0; return ` ${ctx.label} : ${ctx.raw} (${pct}%)`; } } } } }
      });
    };
    init();
    return () => { if (chartRefs.current["experts-domaine-pie"]) chartRefs.current["experts-domaine-pie"].destroy(); };
  }, [experts]);

  // Filtre checkbox pour histogrammes
  function CheckboxFilter({ options, selected, onChange, color }: any) {
    const allSelected = selected.length === 0 || selected.length === options.length;
    const toggleAll = () => { if (allSelected) onChange([]); else onChange([...options]); };
    const toggleOne = (opt: string) => {
      if (selected.includes(opt)) onChange(selected.filter((s: string) => s !== opt));
      else onChange([...selected, opt]);
    };
    return (
      <div style={{ padding: "14px 16px" }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, cursor: "pointer" }}>
          <input type="checkbox" checked={allSelected} onChange={toggleAll} style={{ accentColor: color, width: 13, height: 13, cursor: "pointer" }} />
          <span style={{ fontSize: 12, fontWeight: 700, color: "#0F172A", letterSpacing: "0.03em" }}>Tout sélectionner</span>
        </label>
        <div style={{ height: 1, background: "#F1F5F9", marginBottom: 10 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          {options.map((opt: string) => {
            const isChecked = selected.length === 0 || selected.includes(opt);
            return (
              <label key={opt} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                <input type="checkbox" checked={isChecked} onChange={() => toggleOne(opt)} style={{ accentColor: color, width: 13, height: 13, cursor: "pointer" }} />
                <span style={{ fontSize: 12, color: isChecked ? "#1E293B" : "#94A3B8" }}>{opt}</span>
              </label>
            );
          })}
        </div>
      </div>
    );
  }

  const FilterableBarChartWithCheckbox = ({ id, title, allData, filteredData, xKey, yKey, color, filterOptions, selectedFilters, onFilterChange }: any) => {
    const chartRef = useRef<any>(null);
    useEffect(() => {
      const initChart = async () => {
        await loadChartJs();
        const CJS = (window as any).Chart;
        if (!CJS) return;
        if (chartRef.current) chartRef.current.destroy();
        const canvas = document.getElementById(id) as HTMLCanvasElement;
        if (canvas) {
          chartRef.current = new CJS(canvas, {
            type: "bar",
            data: {
              labels: filteredData.map((d: any) => d[xKey]),
              datasets: [{ label: title, data: filteredData.map((d: any) => d[yKey]), backgroundColor: color, borderRadius: 4, barPercentage: 0.65 }]
            },
            options: {
              responsive: true, maintainAspectRatio: false,
              plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1E293B" } },
              scales: { y: { beginAtZero: true, stepSize: 1, grid: { color: "#F1F5F9" } }, x: { ticks: { font: { size: 11 } }, grid: { display: false } } }
            }
          });
        }
      };
      initChart();
      return () => { if (chartRef.current) chartRef.current.destroy(); };
    }, [filteredData, id, title, xKey, yKey, color]);
    const total = filteredData.reduce((sum: number, d: any) => sum + d[yKey], 0);
    return (
      <div style={{ background: "#FFFFFF", borderRadius: 12, border: "1px solid #E2E8F0", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
        <div style={{ padding: "14px 20px", borderBottom: "1px solid #F1F5F9", background: "#FAFCFE" }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#0F172A" }}>{title}</div>
          <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>{total} au total · {filteredData.length}/{allData.length} affiché(s)</div>
        </div>
        <div style={{ display: "flex" }}>
          <div style={{ width: 180, flexShrink: 0, borderRight: "1px solid #F1F5F9", background: "#FAFCFE", overflowY: "auto", maxHeight: 300 }}>
            <CheckboxFilter options={filterOptions} selected={selectedFilters} onChange={onFilterChange} color={color} />
          </div>
          <div style={{ flex: 1, padding: "16px 20px" }}>
            <ChartCanvas id={id} height={260} />
          </div>
        </div>
      </div>
    );
  };

  function ColorKpiCard({ label, value, sub, bg, textColor, subColor, onClick }: any) {
    return (
      <div onClick={onClick} style={{ background: bg, borderRadius: 12, padding: "20px 22px", cursor: onClick ? "pointer" : "default", transition: "transform 0.15s, box-shadow 0.15s", boxShadow: "0 2px 8px rgba(0,0,0,0.10)", display: "flex", flexDirection: "column", gap: 6 }}
        onMouseEnter={e => { if (onClick) { (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLElement).style.boxShadow = "0 6px 20px rgba(0,0,0,0.15)"; } }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "none"; (e.currentTarget as HTMLElement).style.boxShadow = "0 2px 8px rgba(0,0,0,0.10)"; }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: subColor, letterSpacing: "0.08em", textTransform: "uppercase" }}>{label}</div>
        <div style={{ fontSize: 30, fontWeight: 800, color: textColor, lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 11, color: subColor }}>{sub}</div>
      </div>
    );
  }

  function SectionHeader({ title, borderColor }: { title: string; borderColor: string }) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <div style={{ width: 3, height: 18, background: borderColor, borderRadius: 1, flexShrink: 0 }} />
        <h2 style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", margin: 0, letterSpacing: "0.04em", textTransform: "uppercase" }}>{title}</h2>
      </div>
    );
  }

  // --- Scores IA (déplacé après les analyses) ---
  const scoreChartRef = useRef<HTMLCanvasElement>(null);
  const [scoreChart, setScoreChart] = useState<any>(null);
  const [selectedDomaine, setSelectedDomaine] = useState<string>("tous");
  const domainesDisponibles = ["tous", ...new Set(experts.filter((e: any) => e.cv_analysis_score !== null && e.cv_analysis_score !== undefined).map((e: any) => e.domaine || "Sans domaine"))];
  const expertsWithScore = experts.filter((e: any) => e.cv_analysis_score !== null && e.cv_analysis_score !== undefined && (selectedDomaine === "tous" || (e.domaine || "Sans domaine") === selectedDomaine));
  const scoreLabels: string[] = [];
  const scoreValues: number[] = [];
  const scoreBgColors: string[] = [];
  expertsWithScore.forEach((exp: any) => {
    const domaine = exp.domaine || "Sans domaine";
    scoreLabels.push(`${exp.user?.prenom} ${exp.user?.nom} (${domaine})`);
    scoreValues.push(exp.cv_analysis_score);
    if (exp.cv_analysis_score >= 70) scoreBgColors.push("#16A34A");
    else if (exp.cv_analysis_score >= 50) scoreBgColors.push("#D97706");
    else scoreBgColors.push("#DC2626");
  });
  useEffect(() => {
    if (!scoreChartRef.current || scoreLabels.length === 0) return;
    const initScoreChart = async () => {
      await loadChartJs();
      const CJS = (window as any).Chart;
      if (!CJS) return;
      if (scoreChart) scoreChart.destroy();
      const ctx = scoreChartRef.current!.getContext("2d");
      if (ctx) {
        const newChart = new CJS(ctx, {
          type: "bar",
          data: {
            labels: scoreLabels,
            datasets: [{ label: "Score IA (0-100)", data: scoreValues, backgroundColor: scoreBgColors, borderRadius: 4, barPercentage: 0.75, categoryPercentage: 0.85 }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: (context: any) => `Score : ${context.raw}/100` }, backgroundColor: "#1E293B" } },
            scales: {
              x: { ticks: { autoSkip: true, maxRotation: 45, minRotation: 45, font: { size: 10 } }, grid: { display: false } },
              y: { beginAtZero: true, max: 100, grid: { color: "#F1F5F9" }, title: { display: true, text: "Score / 100", font: { size: 11, weight: "600" }, color: "#64748B" } }
            }
          }
        });
        setScoreChart(newChart);
      }
    };
    initScoreChart();
    return () => { if (scoreChart) scoreChart.destroy(); };
  }, [experts, selectedDomaine]);

  // --- RENDU PRINCIPAL ---
  const kpiRow1 = [
    { label: "Startups totales",  value: startups.length,    sub: `${startupValides} validées`,      bg: "linear-gradient(135deg,#2563EB,#1D4ED8)", textColor: "#fff", subColor: "#BFDBFE", onClick: () => setTab("utilisateurs") },
    { label: "Experts validés",   value: expertValides,       sub: `${experts.length} inscrits`,       bg: "linear-gradient(135deg,#0891B2,#0369A1)", textColor: "#fff", subColor: "#BAE6FD", onClick: () => setTab("utilisateurs") },
    { label: "Demandes",          value: demandes.length,     sub: `${demandes.filter((d:any)=>d.statut==="en_attente").length} en attente`, bg: "linear-gradient(135deg,#059669,#047857)", textColor: "#fff", subColor: "#A7F3D0", onClick: () => setTab("demandes") },
    { label: "Satisfaction",      value: satPct ? `${satPct}%` : "—", sub: `${temosPublies.length} avis · ${avgNote>0?avgNote.toFixed(1):"—"}/5`, bg: "linear-gradient(135deg,#7C3AED,#6D28D9)", textColor: "#fff", subColor: "#DDD6FE", onClick: undefined },
  ];
  const kpiRow2 = [
    { label: "Formations publiées", value: formations.filter((f:any)=>f.statut==="publie").length,      sub: `${formations.filter((f:any)=>f.statut!=="publie"&&f.statut!=="archive").length} à valider`,     bg: "linear-gradient(135deg,#2563EB,#1D4ED8)", textColor: "#fff", subColor: "#BFDBFE", onClick: () => setTab("services") },
    { label: "Podcasts publiés",    value: (podcasts||[]).filter((p:any)=>p.statut==="publie").length,   sub: `${(podcasts||[]).filter((p:any)=>p.statut!=="publie"&&p.statut!=="archive").length} à valider`,  bg: "linear-gradient(135deg,#0891B2,#0369A1)", textColor: "#fff", subColor: "#BAE6FD", onClick: () => setTab("services") },
    { label: "Articles publiés",    value: (articles||[]).filter((a:any)=>a.statut==="publie").length,   sub: `${(articles||[]).filter((a:any)=>a.statut==="brouillon").length} brouillons`,                   bg: "linear-gradient(135deg,#059669,#047857)", textColor: "#fff", subColor: "#A7F3D0", onClick: () => setTab("contenu_accueil") },
    { label: "En attente",          value: enAttente,                                                     sub: "Experts + Startups",                                                                             bg: "linear-gradient(135deg,#D97706,#B45309)", textColor: "#fff", subColor: "#FDE68A", onClick: () => setTab("utilisateurs") },
  ];

  const totalStartupsSecteur = startupSecteurDataFull.reduce((s, d) => s + d.count, 0);
  const totalExpertsDomaine = expertDomaineDataFull.reduce((s, d) => s + d.count, 0);

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg, #1E40AF 0%, #1D4ED8 40%, #2563EB 70%, #3B82F6 100%)",
        borderRadius: 16, padding: "24px 32px", marginBottom: 28,
        display: "flex", justifyContent: "space-between", alignItems: "center",
        flexWrap: "wrap", gap: 20,
        boxShadow: "0 4px 20px rgba(37,99,235,0.30)",
      }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.85)", marginBottom: 6 }}>
            {new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "#FFFFFF", margin: 0, letterSpacing: "-0.3px" }}>Tableau de bord</h1>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.75)", marginTop: 4 }}>Vue consolidée des données de la plateforme</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 32, flexWrap: "wrap" }}>
          {[
            { label: "Experts", value: experts.length },
            { label: "Startups", value: startups.length },
            { label: "Demandes", value: demandes.length },
            { label: "Satisfaction", value: satPct ? `${satPct}%` : "—" },
          ].map(item => (
            <div key={item.label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#FFFFFF", lineHeight: 1 }}>{item.value}</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.75)", marginTop: 3 }}>{item.label}</div>
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: 7, background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.20)", borderRadius: 99, padding: "6px 14px" }}>
            <div style={{ width: 7, height: 7, borderRadius: "50%", background: isOnline ? "#4ADE80" : "#F87171", animation: isOnline ? "pulse 1.5s infinite" : "none" }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: "#FFFFFF" }}>{isOnline ? "En ligne" : "Hors ligne"}</span>
          </div>
        </div>
      </div>

      {/* Ligne 1 KPI */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 14 }}>
        {kpiRow1.map(k => <ColorKpiCard key={k.label} {...k} />)}
      </div>

      {/* Ligne 2 KPI */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 28 }}>
        {kpiRow2.map(k => <ColorKpiCard key={k.label} {...k} />)}
      </div>

      {/* ========== SERVICES (vertical avec filtre et couleurs) ========== */}
      <div style={{ marginBottom: 28 }}>
        <SectionHeader title="Services les plus demandés" borderColor="#3B82F6" />
        <div style={{ background: "#FFFFFF", borderRadius: 12, border: "1px solid #E2E8F0", padding: "20px 24px", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
            <select value={selectedServiceFilter} onChange={(e) => setSelectedServiceFilter(e.target.value)}
              style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "#FAFCFE", fontSize: 12, cursor: "pointer" }}>
              <option value="all">Tous les services</option>
              {servicesDataRaw.map(s => <option key={s.service} value={s.service}>{s.service}</option>)}
            </select>
          </div>
          <ChartCanvas id="services-bar-chart" height={280} />
        </div>
      </div>

      {/* ========== ANALYSE EXPERTS ========== */}
      <div style={{ marginBottom: 28 }}>
        <SectionHeader title="Analyse des experts" borderColor="#0891B2" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <FilterableBarChartWithCheckbox
            id="experts-par-ville" title="Experts par ville"
            allData={expertVilleDataFull} filteredData={expertVilleFiltered}
            xKey="ville" yKey="count" color="#2563EB"
            filterOptions={expertVilleDataFull.map((d: any) => d.ville)}
            selectedFilters={expertVilleSelections} onFilterChange={setExpertVilleSelections}
          />
          <div style={{ background: "#FFFFFF", borderRadius: 12, border: "1px solid #E2E8F0", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid #F1F5F9", background: "#FAFCFE", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: "#0F172A" }}>Experts par domaine</div>
                <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>{totalExpertsDomaine} au total · {expertDomaineDataFull.length} domaines</div>
              </div>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#2563EB" }} />
            </div>
            <div style={{ padding: "16px 20px", display: "flex", gap: 20, alignItems: "center" }}>
              <div style={{ position: "relative", width: 200, height: 200, flexShrink: 0 }}>
                <canvas id="experts-domaine-pie" style={{ width: "100%", height: "100%" }} />
                <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", textAlign: "center", pointerEvents: "none" }}>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#2563EB", lineHeight: 1 }}>{totalExpertsDomaine}</div>
                  <div style={{ fontSize: 10, color: "#94A3B8", marginTop: 2 }}>experts</div>
                </div>
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7, overflowY: "auto", maxHeight: 200 }}>
                {expertDomaineDataFull.map((d, i) => {
                  const pct = totalExpertsDomaine > 0 ? Math.round(d.count / totalExpertsDomaine * 100) : 0;
                  const colors = ["#2563EB","#059669","#D97706","#7C3AED","#DB2777","#0891B2","#EA580C","#16A34A","#9333EA","#0E7490"];
                  return (
                    <div key={d.domaine} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 3, background: colors[i % colors.length], flexShrink: 0 }} />
                      <div style={{ flex: 1, fontSize: 11.5, color: "#1E293B", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.domaine}</div>
                      <div style={{ fontSize: 11, color: "#94A3B8", fontWeight: 600, flexShrink: 0 }}>{d.count} <span style={{ color: colors[i % colors.length] }}>({pct}%)</span></div>
                    </div>
                  );
                })}
                {expertDomaineDataFull.length === 0 && <div style={{ fontSize: 12, color: "#94A3B8", textAlign: "center", paddingTop: 20 }}>Aucune donnée</div>}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========== ANALYSE STARTUPS ========== */}
      <div style={{ marginBottom: 28 }}>
        <SectionHeader title="Analyse des startups" borderColor="#059669" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <FilterableBarChartWithCheckbox
            id="startups-par-ville" title="Startups par ville"
            allData={startupVilleDataFull} filteredData={startupVilleFiltered}
            xKey="ville" yKey="count" color="#059669"
            filterOptions={startupVilleDataFull.map((d: any) => d.ville)}
            selectedFilters={startupVilleSelections} onFilterChange={setStartupVilleSelections}
          />
          <div style={{ background: "#FFFFFF", borderRadius: 12, border: "1px solid #E2E8F0", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid #F1F5F9", background: "#FAFCFE", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: "#0F172A" }}>Startups par secteur</div>
                <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>{totalStartupsSecteur} au total · {startupSecteurDataFull.length} secteurs</div>
              </div>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#059669" }} />
            </div>
            <div style={{ padding: "16px 20px", display: "flex", gap: 20, alignItems: "center" }}>
              <div style={{ position: "relative", width: 200, height: 200, flexShrink: 0 }}>
                <canvas id="startups-secteur-pie" style={{ width: "100%", height: "100%" }} />
                <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", textAlign: "center", pointerEvents: "none" }}>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#059669", lineHeight: 1 }}>{totalStartupsSecteur}</div>
                  <div style={{ fontSize: 10, color: "#94A3B8", marginTop: 2 }}>startups</div>
                </div>
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7, overflowY: "auto", maxHeight: 200 }}>
                {startupSecteurDataFull.map((d, i) => {
                  const pct = totalStartupsSecteur > 0 ? Math.round(d.count / totalStartupsSecteur * 100) : 0;
                  const colors = ["#2563EB","#059669","#D97706","#7C3AED","#DB2777","#0891B2","#EA580C","#16A34A","#9333EA","#0E7490"];
                  return (
                    <div key={d.secteur} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 3, background: colors[i % colors.length], flexShrink: 0 }} />
                      <div style={{ flex: 1, fontSize: 11.5, color: "#1E293B", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.secteur}</div>
                      <div style={{ fontSize: 11, color: "#94A3B8", fontWeight: 600, flexShrink: 0 }}>{d.count} <span style={{ color: colors[i % colors.length] }}>({pct}%)</span></div>
                    </div>
                  );
                })}
                {startupSecteurDataFull.length === 0 && <div style={{ fontSize: 12, color: "#94A3B8", textAlign: "center", paddingTop: 20 }}>Aucune donnée</div>}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========== SCORES IA (déplacé ici, après startups) ========== */}
      {experts.some((e: any) => e.cv_analysis_score !== null && e.cv_analysis_score !== undefined) && (
        <div style={{ marginBottom: 28 }}>
          <SectionHeader title="Scores IA des CV analysés" borderColor="#7C3AED" />
          <div style={{ background: "#FFFFFF", borderRadius: 12, border: "1px solid #E2E8F0", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid #F1F5F9", background: "#FAFCFE" }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "#0F172A" }}>Distribution des scores par expert</div>
              <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>{expertsWithScore.length} expert{expertsWithScore.length > 1 ? "s" : ""} analysé{expertsWithScore.length > 1 ? "s" : ""}</div>
            </div>
            <div style={{ display: "flex" }}>
              <div style={{ width: 200, flexShrink: 0, borderRight: "1px solid #F1F5F9", background: "#FAFCFE" }}>
                <div style={{ padding: "12px 16px", borderBottom: "1px solid #F1F5F9" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.07em", textTransform: "uppercase" }}>Filtrer par domaine</div>
                </div>
                <div style={{ padding: "10px 16px", display: "flex", flexDirection: "column", gap: 7 }}>
                  {domainesDisponibles.map(d => (
                    <label key={d} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                      <input type="radio" name="domaine-filter" checked={selectedDomaine === d} onChange={() => setSelectedDomaine(d)}
                        style={{ accentColor: "#7C3AED", width: 13, height: 13, cursor: "pointer" }} />
                      <span style={{ fontSize: 12, color: selectedDomaine === d ? "#0F172A" : "#94A3B8", fontWeight: selectedDomaine === d ? 600 : 400 }}>
                        {d === "tous" ? "Tous les domaines" : d}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div style={{ flex: 1, padding: "20px 24px" }}>
                {expertsWithScore.length === 0 ? (
                  <div style={{ height: 360, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 13 }}>
                    Aucun expert analysé dans ce domaine.
                  </div>
                ) : (
                  <div style={{ height: 360, position: "relative" }}>
                    <canvas ref={scoreChartRef} style={{ width: "100%", height: "100%" }} />
                  </div>
                )}
                <div style={{ marginTop: 16, display: "flex", gap: 24, flexWrap: "wrap", borderTop: "1px solid #F1F5F9", paddingTop: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}><div style={{ width: 10, height: 10, background: "#16A34A", borderRadius: 2 }} /><span style={{ fontSize: 11, color: "#64748B" }}>≥ 70 — Recommandé</span></div>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}><div style={{ width: 10, height: 10, background: "#D97706", borderRadius: 2 }} /><span style={{ fontSize: 11, color: "#64748B" }}>50–69 — Limite</span></div>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}><div style={{ width: 10, height: 10, background: "#DC2626", borderRadius: 2 }} /><span style={{ fontSize: 11, color: "#64748B" }}>&lt; 50 — Non recommandé</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}
// ===================== MODAL EXPERT DETAIL - VERSION PROFESSIONNELLE =====================
function ModalExpertDetail({ expert, onClose, onValider, onRefuser }: any) {
  const [analyzing, setAnalyzing] = useState(false);
  const [extractedInfos, setExtractedInfos] = useState<any>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<any>(null);
  const [extractingPhoto, setExtractingPhoto] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "cv">("info");
  const [mlScore, setMlScore] = useState<number | null>(null);
  const [mlDecision, setMlDecision] = useState<string | null>(null);

  // Extraction auto de la photo
  useEffect(() => {
    const autoExtractPhoto = async () => {
      if (!expert.cv) return;
      setExtractingPhoto(true);
      try {
        const cvRes = await fetch(`${BASE}/uploads/cv/${expert.cv}`);
        const blob = await cvRes.blob();
        const file = new File([blob], expert.cv, { type: "application/pdf" });
        const fd = new FormData();
        fd.append("file", file);
        const r = await fetch(`${FASTAPI_BASE}/extract-photo`, { method: "POST", body: fd });
        if (r.ok) {
          const data = await r.json();
          setPhoto(data);
        }
      } catch (err) {
        console.warn("Extraction photo non disponible");
      }
      setExtractingPhoto(false);
    };
    autoExtractPhoto();
  }, [expert.cv]);

  // Analyse du CV via l'API NestJS
  const handleAnalyzeCV = async () => {
    if (!expert.cv) {
      setAnalysisError("Aucun CV disponible.");
      return;
    }
    setAnalyzing(true);
    setAnalysisError(null);
    setExtractedInfos(null);
    setMlScore(null);
    setMlDecision(null);

    try {
      const response = await fetch(`${BASE}/experts/${expert.id}/analyze-cv`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('access_token')}`
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Erreur analyse');
      }

      const data = await response.json();

      // Récupération des langues (selon la structure du backend)
      let langues = [];
      if (data.langues) {
        langues = data.langues;
      } else if (data.infos && data.infos.langues) {
        langues = data.infos.langues;
      }

      setMlScore(data.score);
      setMlDecision(data.decision);
      setExtractedInfos({
        prenom: expert.user?.prenom,
        nom: expert.user?.nom,
        email: data.email,
        telephone: data.telephone,
        ville: data.ville,
        age: data.age,
        experience: data.experience,
        sexe: data.sexe,
        domaine: data.domaine || expert.domaine || "Non détecté",
        skills: data.skills || [],
        competences_techniques: data.skills || [],
        certifications: data.certifications || [],
        langues: langues,            // ✅ Langues extraites
        experiences: data.experiences || [],
        formations: data.formations || [],
        soft_skills: data.soft_skills || [],
        centres_interet: data.centres_interet || []
      });

      setActiveTab("cv");
    } catch (err: any) {
      setAnalysisError(err.message || "Erreur réseau");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleExtractPhoto = async () => {
    if (!expert.cv) {
      alert("Aucun CV disponible");
      return;
    }
    setExtractingPhoto(true);
    try {
      const cvRes = await fetch(`${BASE}/uploads/cv/${expert.cv}`);
      const blob = await cvRes.blob();
      const file = new File([blob], expert.cv, { type: "application/pdf" });
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch(`${FASTAPI_BASE}/extract-photo`, { method: "POST", body: fd });
      const data = await r.json();
      setPhoto(data);
    } catch (err) {
      console.error("Erreur extraction photo:", err);
    }
    setExtractingPhoto(false);
  };

  const statutColor: Record<string, { bg: string; text: string; label: string }> = {
    en_attente: { bg: "#FEF3C7", text: "#92400E", label: "En attente" },
    valide:     { bg: "#D1FAE5", text: "#065F46", label: "Validé" },
    refuse:     { bg: "#FEE2E2", text: "#991B1B", label: "Refusé" },
  };
  const st = statutColor[expert.statut] || statutColor.en_attente;

  return (
    <div className="mel-overlay" onClick={onClose}>
      <div className="mel-modal" onClick={(e: any) => e.stopPropagation()}>

        {/* ── SIDEBAR GAUCHE (sans icônes) ── */}
        <div className="mel-sidebar">
          <div className="mel-avatar-initials">
            {expert.user?.prenom?.[0]}{expert.user?.nom?.[0]}
          </div>
          <div className="mel-sid-name">
            {expert.user?.prenom}<br /><strong>{expert.user?.nom}</strong>
          </div>
          <div className="mel-sid-domain">{expert.domaine || "Expert"}</div>
          <span className="mel-statut-badge" style={{ background: st.bg, color: st.text }}>
            {st.label}
          </span>
          <div className="mel-sid-meta">
            <div className="mel-sid-row"><span className="mel-sid-icon">Email :</span><span>{expert.user?.email || "—"}</span></div>
            <div className="mel-sid-row"><span className="mel-sid-icon">Tél :</span><span>{expert.user?.telephone || "—"}</span></div>
            <div className="mel-sid-row"><span className="mel-sid-icon">Localisation :</span><span>{expert.localisation || "—"}</span></div>
            {expert.annee_debut_experience && (
              <div className="mel-sid-row"><span className="mel-sid-icon">Expérience :</span><span>{new Date().getFullYear() - expert.annee_debut_experience} ans</span></div>
            )}
          </div>
          {expert.cv && (
            <a href={`${BASE}/uploads/cv/${expert.cv}`} target="_blank" rel="noopener noreferrer" className="mel-cv-link">
              Voir le CV PDF
            </a>
          )}
          {expert.statut === "en_attente" && (
            <div className="mel-actions">
              <button className="mel-btn-refuse" onClick={() => onRefuser(expert.id)}>Refuser</button>
              <button className="mel-btn-accept" onClick={() => onValider(expert.id)}>Accepter</button>
            </div>
          )}
        </div>

        {/* ── CONTENU DROIT ── */}
        <div className="mel-content">
          <div className="mel-content-header">
            <div className="mel-tabs">
              <button className={`mel-tab ${activeTab === "info" ? "active" : ""}`} onClick={() => setActiveTab("info")}>Profil</button>
              <button className={`mel-tab ${activeTab === "cv" ? "active" : ""}`} onClick={() => setActiveTab("cv")}>
                Analyse CV
                {extractedInfos && <span className="mel-tab-dot" />}
              </button>
            </div>
            <button className="mel-close" onClick={onClose}>Fermer</button>
          </div>

          {/* ONGLET PROFIL */}
          {activeTab === "info" && (
            <div className="mel-body">
              {expert.description && (
                <div className="mel-card">
                  <div className="mel-card-title">À propos</div>
                  <p className="mel-card-text">{expert.description}</p>
                </div>
              )}
              <div className="mel-card">
                <div className="mel-card-title">Informations enregistrées</div>
                <div className="mel-info-grid">
                  {[
                    { label: "Prénom", val: expert.user?.prenom },
                    { label: "Nom", val: expert.user?.nom },
                    { label: "Email", val: expert.user?.email },
                    { label: "Téléphone", val: expert.user?.telephone },
                    { label: "Localisation", val: expert.localisation },
                    { label: "Domaine", val: expert.domaine },
                    { label: "Statut", val: expert.statut },
                    { label: "Exp. depuis", val: expert.annee_debut_experience ? `${expert.annee_debut_experience}` : null },
                  ].map((row, i) => row.val && (
                    <div key={i} className="mel-info-item">
                      <span className="mel-info-label">{row.label}</span>
                      <span className="mel-info-val">{row.val}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button className={`mel-analyze-btn ${analyzing ? "loading" : ""}`} onClick={handleAnalyzeCV} disabled={analyzing || !expert.cv}>
                {analyzing ? "Extraction en cours..." : "Analyser le CV automatiquement"}
              </button>
              {analysisError && <div className="mel-error">{analysisError}</div>}
            </div>
          )}

          {/* ONGLET ANALYSE CV */}
          {activeTab === "cv" && (
            <div className="mel-body">
              {!extractedInfos && !analyzing && (
                <div className="mel-empty">
                  <div className="mel-empty-icon">CV</div>
                  <div className="mel-empty-title">Aucune analyse disponible</div>
                  <div className="mel-empty-sub">Cliquez sur "Analyser le CV" dans l'onglet Profil</div>
                  <button className="mel-analyze-btn" onClick={() => setActiveTab("info")} style={{ marginTop: 16 }}>Retour au profil</button>
                </div>
              )}

              {analyzing && (
                <div className="mel-loading-card">
                  <div className="mel-loading-ring" />
                  <div className="mel-loading-title">Analyse en cours</div>
                  <div className="mel-loading-sub">Lecture et extraction des données du PDF</div>
                  <div className="mel-loading-steps">
                    <span className="mel-step active">Lecture PDF</span>
                    <span className="mel-step-arrow">→</span>
                    <span className="mel-step">Extraction</span>
                    <span className="mel-step-arrow">→</span>
                    <span className="mel-step">Résultat</span>
                  </div>
                </div>
              )}

              {extractedInfos && !analyzing && (
                <>
                  {/* Score IA */}
                  <div className="mel-card" style={{ borderColor: mlScore !== null && mlScore >= 70 ? "#10B981" : mlScore !== null && mlScore >= 50 ? "#F59E0B" : "#EF4444" }}>
                    <div className="mel-card-title">Score IA (Gradient Boosting)</div>
                    {mlScore !== null ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                        <div style={{ fontSize: 32, fontWeight: 800, color: mlScore >= 70 ? "#10B981" : mlScore >= 50 ? "#D97706" : "#DC2626" }}>
                          {mlScore}<span style={{ fontSize: 16, fontWeight: 400 }}>/100</span>
                        </div>
                        <div style={{ background: mlDecision === "ACCEPTER" ? "#DCFCE7" : "#FEE2E2", color: mlDecision === "ACCEPTER" ? "#166534" : "#991B1B", borderRadius: 99, padding: "4px 14px", fontWeight: 700, fontSize: 13 }}>
                          {mlDecision === "ACCEPTER" ? "Recommandé" : "Non recommandé"}
                        </div>
                        <div style={{ fontSize: 12, color: "#475569" }}>
                          Seuil d'acceptation : ≥ 70/100
                        </div>
                      </div>
                    ) : (
                      <div style={{ color: "#64748B", fontSize: 13 }}>Score non disponible – relancez l'analyse</div>
                    )}
                  </div>

                  {/* Photo du CV */}
                  <div className="mel-card">
                    <div className="mel-card-title">Photo du CV</div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                      {photo?.photo_trouvee ? (
                        <img src={`data:${photo.photo_format};base64,${photo.photo_base64}`} alt="Photo du CV" style={{ width: "100px", height: "100px", borderRadius: "12px", objectFit: "cover", border: "2px solid #E2E8F0" }} />
                      ) : (
                        <div style={{ width: "100px", height: "100px", background: "#F1F5F9", borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: "12px", textAlign: "center" }}>
                          {extractingPhoto ? "Extraction..." : "Pas de photo"}
                        </div>
                      )}
                      <button onClick={handleExtractPhoto} disabled={extractingPhoto} style={{ background: "#2563EB", color: "white", border: "none", padding: "6px 12px", borderRadius: "8px", fontSize: "12px", fontWeight: 500, cursor: extractingPhoto ? "not-allowed" : "pointer" }}>
                        {extractingPhoto ? "Extraction..." : "Extraire la photo"}
                      </button>
                    </div>
                  </div>

                  {/* Identité extraite – AVEC DOMAINE */}
                  <div className="mel-card">
                    <div className="mel-card-title">Identité extraite du CV</div>
                    <div className="mel-info-grid">
                      {[
                        { label: "Prénom", val: extractedInfos.prenom },
                        { label: "Nom", val: extractedInfos.nom },
                        { label: "Email", val: extractedInfos.email },
                        { label: "Téléphone", val: extractedInfos.telephone },
                        { label: "Ville", val: extractedInfos.ville },
                        { label: "Âge", val: extractedInfos.age ? `${extractedInfos.age} ans` : null },
                        { label: "Sexe", val: extractedInfos.sexe },
                        { label: "Expérience", val: extractedInfos.experience ? `${extractedInfos.experience} ans` : null },
                        { label: "Domaine IA", val: extractedInfos.domaine },
                        { label: "Nationalité", val: extractedInfos.nationalite },
                        { label: "Permis", val: extractedInfos.permis },
                        { label: "Niveau étude", val: extractedInfos.niveau_etude },
                      ].map((row, i) => row.val && (
                        <div key={i} className="mel-info-item">
                          <span className="mel-info-label">{row.label}</span>
                          <span className="mel-info-val">{row.val}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Compétences techniques */}
                  {(extractedInfos.competences_techniques?.length > 0 || extractedInfos.skills?.length > 0) && (
                    <div className="mel-card">
                      <div className="mel-card-title">Compétences techniques <span className="mel-count">{(extractedInfos.competences_techniques || extractedInfos.skills || []).length}</span></div>
                      <div className="mel-tags-wrap">
                        {(extractedInfos.competences_techniques || extractedInfos.skills || []).map((s: string, i: number) => <span key={i} className="mel-tag mel-tag-teal">{s}</span>)}
                      </div>
                    </div>
                  )}

                  {/* Soft Skills */}
                  {extractedInfos.soft_skills?.length > 0 && (
                    <div className="mel-card">
                      <div className="mel-card-title">Soft Skills <span className="mel-count">{extractedInfos.soft_skills.length}</span></div>
                      <div className="mel-tags-wrap">{extractedInfos.soft_skills.map((s: string, i: number) => <span key={i} className="mel-tag mel-tag-purple">{s}</span>)}</div>
                    </div>
                  )}

                  {/* Langues (avec message si vide) */}
                  <div className="mel-card">
                    <div className="mel-card-title">Langues</div>
                    {extractedInfos.langues && extractedInfos.langues.length > 0 ? (
                      <div className="mel-tags-wrap">
                        {extractedInfos.langues.map((l: any, i: number) => (
                          <span key={i} className="mel-tag mel-tag-blue">
                            {l.langue}{l.niveau && l.niveau !== "Non spécifié" ? ` · ${l.niveau}` : ""}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="mel-tags-wrap">Aucune langue détectée</div>
                    )}
                  </div>

                  {/* Expériences */}
                  {extractedInfos.experiences?.length > 0 && (
                    <div className="mel-card">
                      <div className="mel-card-title">Expériences <span className="mel-count">{extractedInfos.experiences.length}</span></div>
                      <div className="mel-timeline">
                        {extractedInfos.experiences.map((exp: any, i: number) => (
                          <div key={i} className="mel-timeline-item">
                            <div className="mel-timeline-dot" />
                            <div className="mel-timeline-body">
                              <div className="mel-timeline-title">{exp.titre || "Poste"}</div>
                              {exp.entreprise && <div className="mel-timeline-sub">{exp.entreprise}</div>}
                              <div className="mel-timeline-date">{exp.debut} – {exp.fin}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Formations */}
                  {extractedInfos.formations?.length > 0 && (
                    <div className="mel-card">
                      <div className="mel-card-title">Formations <span className="mel-count">{extractedInfos.formations.length}</span></div>
                      <div className="mel-timeline">
                        {extractedInfos.formations.map((f: any, i: number) => (
                          <div key={i} className="mel-timeline-item">
                            <div className="mel-timeline-dot mel-timeline-dot-green" />
                            <div className="mel-timeline-body">
                              <div className="mel-timeline-title">{f.diplome || "Diplôme"}</div>
                              {f.etablissement && <div className="mel-timeline-sub">{f.etablissement}</div>}
                              {f.debut && <div className="mel-timeline-date">{f.debut}{f.fin ? ` – ${f.fin}` : ""}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Certifications */}
                  {extractedInfos.certifications?.length > 0 && (
                    <div className="mel-card">
                      <div className="mel-card-title">Certifications</div>
                      <div className="mel-tags-wrap">{extractedInfos.certifications.map((c: any, i: number) => <span key={i} className="mel-tag mel-tag-amber">{typeof c === "string" ? c : c.nom}</span>)}</div>
                    </div>
                  )}

                  {/* Centres d'intérêt */}
                  {extractedInfos.centres_interet?.length > 0 && (
                    <div className="mel-card">
                      <div className="mel-card-title">Centres d'intérêt</div>
                      <div className="mel-tags-wrap">{extractedInfos.centres_interet.map((c: string, i: number) => <span key={i} className="mel-tag mel-tag-gray">{c}</span>)}</div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Styles (inchangés, identiques à l'original) */}
      <style jsx>{`
        .mel-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.65);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
          animation: melFadeIn 0.2s ease;
        }
        @keyframes melFadeIn { from { opacity: 0; } to { opacity: 1; } }
        .mel-modal {
          background: #fff;
          border-radius: 20px;
          width: 100%;
          max-width: 860px;
          max-height: 90vh;
          display: flex;
          overflow: hidden;
          box-shadow: 0 32px 80px rgba(0,0,0,0.22);
          animation: melSlideUp 0.25s cubic-bezier(0.16,1,0.3,1);
        }
        @keyframes melSlideUp { from { opacity: 0; transform: translateY(24px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        .mel-sidebar {
          width: 230px;
          flex-shrink: 0;
          background: linear-gradient(160deg, #0F172A 0%, #1E293B 100%);
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 32px 20px 24px;
          gap: 0;
          overflow-y: auto;
        }
        .mel-avatar-initials {
          width: 86px;
          height: 86px;
          border-radius: 50%;
          background: linear-gradient(135deg, #00BFA5, #0097A7);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 26px;
          font-weight: 800;
          color: #fff;
          letter-spacing: -1px;
          margin-bottom: 16px;
        }
        .mel-sid-name { color: #fff; font-size: 15px; font-weight: 500; text-align: center; margin-bottom: 4px; line-height: 1.4; }
        .mel-sid-name strong { font-weight: 800; }
        .mel-sid-domain { font-size: 11.5px; color: #00BFA5; font-weight: 600; text-align: center; margin-bottom: 14px; text-transform: uppercase; letter-spacing: 0.5px; }
        .mel-statut-badge { padding: 4px 12px; border-radius: 99px; font-size: 11px; font-weight: 700; margin-bottom: 20px; }
        .mel-sid-meta { width: 100%; display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px; }
        .mel-sid-row { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; color: rgba(255,255,255,0.6); word-break: break-all; }
        .mel-sid-icon { font-size: 13px; flex-shrink: 0; margin-top: 1px; }
        .mel-cv-link { display: block; width: 100%; text-align: center; background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.85); padding: 9px 14px; border-radius: 10px; text-decoration: none; font-size: 12.5px; font-weight: 600; transition: background 0.2s; margin-bottom: 16px; }
        .mel-cv-link:hover { background: rgba(255,255,255,0.14); }
        .mel-actions { width: 100%; display: flex; flex-direction: column; gap: 8px; margin-top: auto; }
        .mel-btn-accept { width: 100%; padding: 10px; border-radius: 10px; border: none; background: #10B981; color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; transition: background 0.2s; }
        .mel-btn-accept:hover { background: #059669; }
        .mel-btn-refuse { width: 100%; padding: 10px; border-radius: 10px; border: none; background: rgba(239,68,68,0.15); color: #FCA5A5; font-size: 13px; font-weight: 700; cursor: pointer; transition: all 0.2s; }
        .mel-btn-refuse:hover { background: #EF4444; color: #fff; }
        .mel-content { flex: 1; display: flex; flex-direction: column; overflow: hidden; min-width: 0; }
        .mel-content-header { padding: 16px 20px; border-bottom: 1px solid #F1F5F9; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; background: #FAFCFE; }
        .mel-tabs { display: flex; gap: 4px; background: #F1F5F9; padding: 4px; border-radius: 10px; }
        .mel-tab { padding: 7px 18px; border-radius: 7px; border: none; cursor: pointer; font-size: 13px; font-weight: 600; color: #64748B; background: transparent; transition: all 0.18s; position: relative; display: flex; align-items: center; gap: 6px; }
        .mel-tab.active { background: #fff; color: #0F172A; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }
        .mel-tab-dot { width: 7px; height: 7px; border-radius: 50%; background: #10B981; display: inline-block; }
        .mel-close { width: 32px; height: 32px; border-radius: 8px; border: none; background: #F1F5F9; color: #64748B; cursor: pointer; font-size: 14px; display: flex; align-items: center; justify-content: center; transition: all 0.18s; }
        .mel-close:hover { background: #E2E8F0; color: #0F172A; }
        .mel-body { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 14px; }
        .mel-card { background: #fff; border: 1px solid #E2E8F0; border-radius: 14px; padding: 16px 18px; }
        .mel-card-title { font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 14px; display: flex; align-items: center; gap: 8px; }
        .mel-count { background: #F1F5F9; color: #64748B; border-radius: 99px; padding: 1px 8px; font-size: 11px; font-weight: 700; }
        .mel-card-text { font-size: 13.5px; color: #334155; line-height: 1.75; margin: 0; }
        .mel-info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
        .mel-info-item { background: #F8FAFC; border-radius: 10px; padding: 10px 12px; border: 1px solid #F1F5F9; }
        .mel-info-label { display: block; font-size: 10px; font-weight: 700; color: #94A3B8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
        .mel-info-val { font-size: 13px; font-weight: 600; color: #1E293B; }
        .mel-tags-wrap { display: flex; flex-wrap: wrap; gap: 7px; }
        .mel-tag { padding: 4px 12px; border-radius: 99px; font-size: 12px; font-weight: 600; }
        .mel-tag-teal { background: #CCFBF1; color: #0F766E; }
        .mel-tag-purple { background: #EDE9FE; color: #6D28D9; }
        .mel-tag-blue { background: #DBEAFE; color: #1D4ED8; }
        .mel-tag-amber { background: #FEF3C7; color: #92400E; }
        .mel-tag-gray { background: #F1F5F9; color: #475569; }
        .mel-links-list { display: flex; flex-direction: column; gap: 8px; }
        .mel-link-item { display: inline-flex; padding: 7px 14px; border-radius: 8px; font-size: 12.5px; font-weight: 600; text-decoration: none; transition: opacity 0.2s; width: fit-content; }
        .mel-link-item:hover { opacity: 0.8; }
        .mel-link-li { background: #EEF2FF; color: #3730A3; }
        .mel-link-gh { background: #F0FDF4; color: #166534; }
        .mel-link-po { background: #FFF7ED; color: #9A3412; }
        .mel-timeline { display: flex; flex-direction: column; gap: 0; }
        .mel-timeline-item { display: flex; gap: 14px; padding-bottom: 16px; position: relative; }
        .mel-timeline-item:last-child { padding-bottom: 0; }
        .mel-timeline-item:not(:last-child)::before { content: ""; position: absolute; left: 6px; top: 16px; bottom: 0; width: 1.5px; background: #E2E8F0; }
        .mel-timeline-dot { width: 13px; height: 13px; border-radius: 50%; background: #00BFA5; flex-shrink: 0; margin-top: 3px; border: 2px solid #fff; box-shadow: 0 0 0 2px #00BFA540; }
        .mel-timeline-dot-green { background: #10B981; box-shadow: 0 0 0 2px #10B98140; }
        .mel-timeline-body { flex: 1; }
        .mel-timeline-title { font-size: 13.5px; font-weight: 700; color: #1E293B; margin-bottom: 2px; }
        .mel-timeline-sub { font-size: 12px; color: #64748B; margin-bottom: 4px; }
        .mel-timeline-date { font-size: 11px; color: #94A3B8; background: #F8FAFC; display: inline-block; padding: 2px 8px; border-radius: 99px; }
        .mel-analyze-btn { display: inline-flex; align-items: center; gap: 8px; background: linear-gradient(135deg, #0F766E, #0D9488); color: #fff; border: none; padding: 11px 22px; border-radius: 10px; font-size: 13.5px; font-weight: 700; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 12px rgba(13,148,136,0.3); }
        .mel-analyze-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(13,148,136,0.4); }
        .mel-analyze-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .mel-analyze-btn.loading { opacity: 0.8; }
        .mel-spin { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; display: inline-block; animation: melSpin 0.7s linear infinite; }
        @keyframes melSpin { to { transform: rotate(360deg); } }
        .mel-error { background: #FEF2F2; color: #DC2626; padding: 12px 14px; border-radius: 10px; font-size: 13px; border: 1px solid #FECACA; }
        .mel-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 24px; text-align: center; }
        .mel-empty-icon { font-size: 48px; margin-bottom: 12px; }
        .mel-empty-title { font-size: 16px; font-weight: 700; color: #1E293B; margin-bottom: 6px; }
        .mel-empty-sub { font-size: 13px; color: #94A3B8; }
        .mel-loading-card { background: #F8FAFC; border-radius: 16px; padding: 40px 24px; text-align: center; border: 1px solid #E2E8F0; }
        .mel-loading-ring { width: 52px; height: 52px; border: 4px solid #E2E8F0; border-top-color: #0D9488; border-radius: 50%; animation: melSpin 0.8s linear infinite; margin: 0 auto 16px; }
        .mel-loading-title { font-size: 16px; font-weight: 700; color: #1E293B; margin-bottom: 6px; }
        .mel-loading-sub { font-size: 13px; color: #94A3B8; margin-bottom: 20px; }
        .mel-loading-steps { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; }
        .mel-step { font-size: 12px; color: #CBD5E1; font-weight: 600; }
        .mel-step.active { color: #0D9488; }
        .mel-step-arrow { color: #CBD5E1; font-size: 12px; }
        .mel-body::-webkit-scrollbar, .mel-sidebar::-webkit-scrollbar { width: 4px; }
        .mel-body::-webkit-scrollbar-track, .mel-sidebar::-webkit-scrollbar-track { background: transparent; }
        .mel-body::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 99px; }
        .mel-sidebar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 99px; }
      `}</style>
    </div>
  );
}
// ===================== MODAL STARTUP DETAIL =====================
function ModalStartupDetail({startup,onClose,onValider,onRefuser}:any){
  return(
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{maxWidth:680}} onClick={(e:any)=>e.stopPropagation()}>
        <div style={{background:`linear-gradient(135deg, ${C.sidebar}, ${C.orange})`,padding:"22px 26px",borderRadius:"20px 20px 0 0"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div style={{display:"flex",alignItems:"center",gap:14}}>
              <div style={{width:52,height:52,borderRadius:14,background:"rgba(255,255,255,.2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26}}>S</div>
              <div>
                <div style={{color:"rgba(255,255,255,.7)",fontSize:10,fontWeight:700,textTransform:"uppercase"}}>Fiche Startup</div>
                <div style={{color:"#fff",fontWeight:800,fontSize:19}}>{startup.nom_startup||`${startup.user?.prenom} ${startup.user?.nom}`}</div>
                <div style={{color:"rgba(255,255,255,.8)",fontSize:12,marginTop:2}}>{startup.secteur||"—"}</div>
              </div>
            </div>
            <button onClick={onClose} style={{background:"rgba(255,255,255,.15)",border:"none",borderRadius:10,width:36,height:36,cursor:"pointer",color:"#fff",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
          </div>
        </div>
        <div style={{padding:"22px 26px",maxHeight:"75vh",overflowY:"auto"}}>
          <div style={{background:"#F8FAFC",borderRadius:14,padding:"16px 18px",marginBottom:16,border:`1px solid ${C.border}`}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              {[
                {label:"Nom complet",val:`${startup.user?.prenom||""} ${startup.user?.nom||""}`},
                {label:"Email",val:startup.user?.email||"—"},
                {label:"Telephone",val:startup.user?.telephone||"—"},
                {label:"Startup",val:startup.nom_startup||"—"},
                {label:"Secteur",val:startup.secteur||"—"},
                {label:"Localisation",val:startup.localisation||startup.user?.localisation||"—"},
                {label:"Taille",val:startup.taille||"—"}
              ].map((row,i)=>(
                <div key={i} style={{background:C.white,borderRadius:10,padding:"10px 14px",border:`1px solid ${C.border}`}}>
                  <div style={{fontSize:9.5,fontWeight:700,color:C.textSub,textTransform:"uppercase",marginBottom:4}}>{row.label}</div>
                  <div style={{fontSize:13,fontWeight:600,color:C.text}}>{row.val}</div>
                </div>
              ))}
            </div>
          </div>
          {startup.description&&<div style={{background:"#F8FAFC",borderRadius:14,padding:"16px 18px",border:`1px solid ${C.border}`}}><p style={{fontSize:13.5,color:"#334155",lineHeight:1.75,margin:0}}>{startup.description}</p></div>}
        </div>
        {startup.statut==="en_attente"&&<div style={{padding:"14px 26px",borderTop:`1px solid ${C.border}`,display:"flex",gap:10,justifyContent:"flex-end",background:"#FAFCFE",borderRadius:"0 0 20px 20px"}}><button className="btn btn-red" onClick={()=>onRefuser(startup.id)}>Refuser</button><button className="btn btn-green" onClick={()=>onValider(startup.id)}>Valider et envoyer email</button></div>}
      </div>
    </div>
  );
}

// ===================== AUTRES MODALES (inchangées) =====================
function resolveExpertChoisi(demande:any,experts:any[]):any|null{
  if(!demande) return null;
  for(const key of['expert_choisi','expert_assigne','expert_selectionne','expert','chosenExpert']){
    const value=demande[key];
    if(value&&typeof value==='object'){
      if(value.user) return value;
      if(value.id){const found=experts.find(e=>e.id===value.id);return found||{...value,user:{id:value.id,prenom:value.prenom||'',nom:value.nom||'',email:value.email||''}};}
    }
  }
  for(const key of['expert_assigne_id','expert_choisi_id','expert_id','chosenExpertId']){
    const id=demande[key];
    if(id&&typeof id==='number'){const found=experts.find(e=>e.id===id);if(found) return found;}
  }
  return null;
}

function ModalDemandeService({demande,experts,onNotifierExperts,onAccepterFormation,onRefuserFormation,onClose,getDemandeDomaine,setSelectedExpertProfile,devisList,onLoadDevis}:any){
  const svc=demande?.service||"";
  const svcNorm = normalizeService(svc);
  const isFormationExistante = svcNorm === "formation-existante";
  const isFormationSurMesure = svcNorm === "formation-sur-mesure";
  const needsExpert = ["consulting","audit-sur-site","nos-plateformes","formation-sur-mesure"].includes(svcNorm);
  const allowRefuse = isFormationExistante;
  const demandeDomaine=getDemandeDomaine(demande);
  const expertsValides=experts.filter((e:any)=>e.statut==="valide");
  let expertsFiltres=expertsValides;
  if(demandeDomaine&&demandeDomaine!=="Autre"){const dl=demandeDomaine.toLowerCase().trim();expertsFiltres=expertsValides.filter((e:any)=>(e.domaine||"").toLowerCase().trim()===dl);}
  const expertsNotifiesIds:number[]=demande?.experts_notifies||[];
  const expertsAcceptesIds:number[]=demande?.experts_acceptes||[];
  const [selectedExperts,setSelectedExperts]=useState<number[]>([]);
  const toggleExpert=(id:number)=>setSelectedExperts(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  const formation=demande?.formation;
  const placesRestantes=formation?.places_limitees?(formation?.places_disponibles??0):null;
  const peutAccepter=!isFormationExistante||!formation?.places_limitees||(placesRestantes!==null&&placesRestantes>0);
  const expertChoisi=resolveExpertChoisi(demande,experts);
  const [devis,setDevis] = useState<any[]>(devisList || []);
  useEffect(()=>{
    if(onLoadDevis && demande?.id) onLoadDevis(demande.id).then(setDevis);
  },[demande?.id, onLoadDevis]);

  return(
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{maxWidth:720}} onClick={(e:any)=>e.stopPropagation()}>
        <div style={{background:`linear-gradient(135deg, ${C.sidebar}, ${C.blueM})`,padding:"22px 26px",borderRadius:"20px 20px 0 0"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:44,height:44,background:"rgba(30,136,229,.3)",borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,color:"#fff",fontWeight:700}}>D</div>
              <div>
                <div style={{color:"rgba(255,255,255,.7)",fontSize:10,fontWeight:700,textTransform:"uppercase"}}>Demande de service</div>
                <div style={{color:"#fff",fontWeight:800,fontSize:19}}>{getServiceLabel(svc)}</div>
                {isFormationSurMesure&&<div style={{color:"#93C5FD",fontSize:11,marginTop:3,fontWeight:600}}>Formation sur mesure — Expert a notifier</div>}
                {isFormationExistante&&<div style={{color:"#86EFAC",fontSize:11,marginTop:3,fontWeight:600}}>Formation existante{placesRestantes!==null?` — ${placesRestantes} place(s) restante(s)`:" — Places illimitees"}</div>}
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <StatusBadge statut={demande.statut}/>
              <button onClick={onClose} style={{background:"rgba(255,255,255,.18)",border:"none",borderRadius:10,width:36,height:36,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#fff",fontSize:16}}>×</button>
            </div>
          </div>
        </div>
        <div style={{padding:"22px 26px",maxHeight:"80vh",overflowY:"auto"}}>
          <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap"}}>
            <span style={{background:isFormationExistante?C.greenL:isFormationSurMesure?C.blueL:C.tealL,color:isFormationExistante?C.green:isFormationSurMesure?C.blue:C.tealD,borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:700}}>
              {getServiceLabel(svc)}
            </span>
            {isFormationSurMesure&&<span style={{background:C.amberL,color:"#92400E",borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:700}}>Expert requis</span>}
            {isFormationExistante&&placesRestantes!==null&&(
              <span style={{background:placesRestantes>0?C.greenL:C.redL,color:placesRestantes>0?C.green:C.red,borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:700}}>
                {placesRestantes>0?`${placesRestantes} place(s)`:"Complet"}
              </span>
            )}
          </div>
          <div style={{background:"#F8FAFC",borderRadius:14,padding:"16px 18px",marginBottom:18,border:`1px solid ${C.border}`}}>
            <div style={{fontWeight:700,fontSize:13,color:C.text,marginBottom:12}}>Client</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              {[
                {label:"Nom",val:`${demande.user?.prenom||""} ${demande.user?.nom||""}`},
                {label:"Email",val:demande.user?.email||"—"},
                {label:"Telephone",val:demande.telephone||demande.user?.telephone||"—"},
                {label:"Startup",val:demande.user?.startup?.nom_startup||"—"},
                {label:"Secteur",val:demande.user?.startup?.secteur||"—"},
                {label:"Domaine",val:getDemandeDomaine(demande)},
              ].map((row,i)=>(
                <div key={i} style={{background:C.white,borderRadius:10,padding:"10px 14px",border:`1px solid ${C.border}`}}>
                  <div style={{fontSize:9.5,fontWeight:700,color:C.textSub,textTransform:"uppercase",marginBottom:4}}>{row.label}</div>
                  <div style={{fontSize:13,fontWeight:600,color:C.text}}>{row.val}</div>
                </div>
              ))}
            </div>
          </div>
          {isFormationExistante&&formation&&(
            <div style={{background:C.greenL,border:`1.5px solid ${C.greenM}40`,borderRadius:14,padding:"16px 18px",marginBottom:18}}>
              <div style={{fontWeight:700,fontSize:13,color:C.green,marginBottom:10}}>Details de la formation</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                {[
                  {label:"Titre",val:formation.titre||"—"},
                  {label:"Domaine",val:formation.domaine||"—"},
                  {label:"Mode",val:formation.mode==="en_ligne"?"En ligne":formation.mode==="presentiel"?"Presentiel":formation.mode||"—"},
                  {label:"Places dispo.",val:formation.places_limitees?(formation.places_disponibles??0)+" places":"Illimitees"},
                  {label:"Prix",val:formation.gratuit?"Gratuit":formation.prix?`${formation.prix} DT`:"—"},
                ].map((row,i)=>(
                  <div key={i} style={{background:C.white,borderRadius:8,padding:"8px 12px",border:`1px solid ${C.greenM}25`}}>
                    <div style={{fontSize:9.5,fontWeight:700,color:C.textSub,textTransform:"uppercase",marginBottom:3}}>{row.label}</div>
                    <div style={{fontSize:13,fontWeight:600,color:C.text}}>{row.val}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {demande.description&&<div style={{background:C.white,borderRadius:12,padding:"14px 16px",marginBottom:18,border:`1px solid ${C.border}`}}><p style={{fontSize:13.5,color:"#334155",lineHeight:1.75,margin:0}}>{demande.description}</p></div>}
          {expertChoisi&&(
            <div style={{background:`linear-gradient(135deg, ${C.purpleL}, #F5F0FF)`,border:`2px solid ${C.purple}40`,borderRadius:16,padding:"20px 22px",marginBottom:18}}>
              <div style={{fontWeight:800,fontSize:14,color:C.purple,marginBottom:12}}>Expert selectionne par le client</div>
              <div style={{background:C.white,borderRadius:12,padding:"18px 20px",border:`1px solid ${C.purple}25`,display:"flex",alignItems:"center",gap:16}}>
                <Avatar prenom={expertChoisi.user?.prenom} nom={expertChoisi.user?.nom} size={54} color={C.purple}/>
                <div style={{flex:1}}>
                  <div style={{fontWeight:900,fontSize:17,color:C.text}}>{expertChoisi.user?.prenom} {expertChoisi.user?.nom}</div>
                  <div style={{fontSize:13,color:C.textSub,marginTop:3}}>{expertChoisi.domaine||"—"} · {expertChoisi.localisation||"—"}</div>
                </div>
                <button className="btn btn-gray" style={{fontSize:12,padding:"6px 13px"}} onClick={()=>setSelectedExpertProfile(expertChoisi)}>Voir profil</button>
              </div>
            </div>
          )}
          {needsExpert&&!isFormationExistante&&!expertChoisi&&(
            <div style={{border:`1.5px solid ${C.border}`,borderRadius:14,overflow:"hidden",marginBottom:18}}>
              <div style={{padding:"12px 16px",background:"#F6F9FC",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontWeight:700,fontSize:13,color:C.text}}>Notifier des experts</div>
                  <div style={{fontSize:11.5,color:C.textSub}}>Domaine : <strong>{demandeDomaine}</strong> · {expertsFiltres.length} disponible(s)</div>
                  {isFormationSurMesure&&<div style={{fontSize:11,color:C.blueM,fontWeight:600,marginTop:3}}>Formation sur mesure — les experts notifies proposeront un programme</div>}
                </div>
                {expertsNotifiesIds.length>0&&<span style={{background:C.tealL,color:C.tealD,borderRadius:99,padding:"3px 10px",fontSize:11,fontWeight:700}}>{expertsNotifiesIds.length} notifie(s)</span>}
              </div>
              <div style={{maxHeight:280,overflowY:"auto"}}>
                {expertsFiltres.length===0?<div style={{padding:"28px",textAlign:"center",color:C.textSub,fontSize:13}}>Aucun expert disponible</div>
                  :expertsFiltres.map((ex:any)=>{
                    const alreadyNotified=expertsNotifiesIds.includes(ex.id);
                    const hasAccepted=expertsAcceptesIds.includes(ex.id);
                    const isSelected=selectedExperts.includes(ex.id);
                    return(
                      <div key={ex.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 16px",borderBottom:`1px solid #F8FAFC`,background:isSelected?`${C.teal}08`:C.white}}>
                        <div style={{display:"flex",alignItems:"center",gap:12}}>
                          <input type="checkbox" checked={isSelected} disabled={alreadyNotified} onChange={()=>{if(!alreadyNotified)toggleExpert(ex.id);}} style={{cursor:alreadyNotified?"not-allowed":"pointer",width:16,height:16,accentColor:C.teal}}/>
                          <Avatar prenom={ex.user?.prenom} nom={ex.user?.nom} size={36}/>
                          <div><div style={{fontWeight:600,fontSize:13.5,color:C.text}}>{ex.user?.prenom} {ex.user?.nom}</div><div style={{fontSize:11,color:C.textSub}}>{ex.domaine||"Expert"} · {ex.localisation||"—"}</div></div>
                        </div>
                        <div style={{display:"flex",gap:6,alignItems:"center"}}>
                          <button className="btn btn-gray" style={{fontSize:11,padding:"4px 10px"}} onClick={()=>setSelectedExpertProfile(ex)}>Profil</button>
                          {alreadyNotified?hasAccepted?<span style={{background:C.greenL,color:C.green,borderRadius:99,padding:"3px 10px",fontSize:11,fontWeight:700}}>Accepte</span>:<span style={{background:C.amberL,color:"#92400E",borderRadius:99,padding:"3px 10px",fontSize:11,fontWeight:700}}>Notifie</span>:<span style={{fontSize:11,color:C.textSub}}>Non notifie</span>}
                        </div>
                      </div>
                    );
                  })}
              </div>
              {selectedExperts.length>0&&(
                <div style={{padding:"12px 16px",background:`${C.teal}08`,borderTop:`1px solid ${C.teal}30`,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                  <span style={{fontSize:13,color:C.tealD,fontWeight:600}}>{selectedExperts.length} selectionne(s)</span>
                  <button className="btn btn-teal" onClick={async()=>{await onNotifierExperts(demande.id,selectedExperts);setSelectedExperts([]);}}>Notifier</button>
                </div>
              )}
            </div>
          )}
          {devis.length>0&&(
            <div style={{border:`2px solid ${C.greenM}30`,borderRadius:16,padding:"16px 18px",marginBottom:18,background:`${C.greenL}10`}}>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
                <div style={{width:32,height:32,borderRadius:8,background:C.greenL,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}><FaCommentDollar/></div>
                <div style={{fontWeight:800,fontSize:14,color:C.text}}>Devis associes ({devis.length})</div>
              </div>
              {devis.map((dv:any)=>(
                <div key={dv.id} style={{background:C.white,border:`1px solid ${C.border}`,borderRadius:10,padding:"12px 14px",marginBottom:8}}>
                  <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8,alignItems:"center"}}>
                    <div>
                      <div style={{fontWeight:700,fontSize:13}}>Montant : {dv.montant?.toLocaleString("fr-TN")} DT</div>
                      <div style={{fontSize:11,color:C.textSub}}>Expert : {dv.expert?.user?.prenom} {dv.expert?.user?.nom} · {new Date(dv.createdAt).toLocaleDateString("fr-FR")}</div>
                    </div>
                    <StatusBadge statut={dv.statut}/>
                  </div>
                  {dv.description&&<div style={{fontSize:12,color:C.textSub,marginTop:6}}>{dv.description.slice(0,100)}</div>}
                </div>
              ))}
            </div>
          )}
          <div style={{background:"#F8FAFC",border:`1px solid ${C.border}`,borderRadius:14,padding:"18px 20px"}}>
            <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:14}}>Actions admin</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:9}}>
              {demande.statut==="en_attente"&&isFormationExistante&&(
                <React.Fragment><button className="btn btn-green" style={{flex:1,justifyContent:"center"}} disabled={!peutAccepter} onClick={()=>peutAccepter&&onAccepterFormation(demande.id)}>{peutAccepter?"Accepter":"Complet — impossible"}</button><button className="btn btn-red" style={{flex:1,justifyContent:"center"}} onClick={()=>onRefuserFormation(demande.id)}>Refuser</button></React.Fragment>
              )}
              {demande.statut==="en_attente"&&!isFormationExistante&&!allowRefuse&&(
                <div style={{background:C.blueL, color:C.blue, borderRadius:8, padding:"8px 12px", fontSize:12, fontWeight:500, textAlign:"center", width:"100%"}}>
                  Cette demande sera traitee par notification d'experts. Aucune action de refus direct n'est disponible.
                </div>
              )}
              {demande.statut==="notifie_experts"&&isFormationExistante&&(
                <button className="btn btn-red" style={{flex:1,justifyContent:"center"}} onClick={()=>onRefuserFormation(demande.id)}>Refuser</button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FormationFormModal({ formation, onClose, onSave }: any) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    titre: formation?.titre || "",
    description: formation?.description || "",
    domaine: formation?.domaine || "",
    mode: formation?.mode || "en_ligne",
    duree: formation?.duree || "",
    localisation: formation?.localisation || "",
    niveau: formation?.niveau || "",
    lien_formation: formation?.lien_formation || "",
    dateDebut: formation?.dateDebut?.split("T")[0] || "",
    dateFin: formation?.dateFin?.split("T")[0] || "",
    type: formation?.type || "payant",
    gratuit: formation?.gratuit || false,
    prix: formation?.prix || "",
    places_limitees: formation?.places_limitees || false,
    places_disponibles: formation?.places_disponibles || "",
    certifiante: formation?.certifiante || false,
    statut: formation?.statut || "publie",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [formateurs, setFormateurs] = useState<any[]>(() => {
    if (formation?.formateur_details && Array.isArray(formation.formateur_details))
      return formation.formateur_details.map((f: any) => ({
        prenom: f.prenom || "",
        nom: f.nom || "",
        domaine: f.domaine || "",
        bio: f.bio || "",
        imageFile: null,
        imagePreview: f.image ? `${BASE}/uploads/formateurs/${f.image}` : "",
      }));
    return [{ prenom: "", nom: "", domaine: "", bio: "", imageFile: null, imagePreview: "" }];
  });

  const DOMAINES = [
    "Marketing Digital", "Finance / Comptabilite", "Ressources Humaines",
    "Developpement Web / Mobile", "Design UI/UX", "Strategie Commerciale",
    "Logistique / Supply Chain", "Intelligence Artificielle / Data",
    "Management", "Communication", "Juridique", "Autre",
  ];

  const addFormateur = () => {
    setFormateurs(prev => [...prev, { prenom: "", nom: "", domaine: "", bio: "", imageFile: null, imagePreview: "" }]);
  };

  const removeFormateur = (index: number) => {
    if (formateurs.length === 1) return;
    setFormateurs(prev => prev.filter((_, i) => i !== index));
  };

  const updateFormateur = (index: number, field: string, value: any) => {
    setFormateurs(prev => prev.map((f, i) => i === index ? { ...f, [field]: value } : f));
  };

  const handleFormateurImage = (index: number, file: File | null) => {
    if (file) {
      const preview = URL.createObjectURL(file);
      setFormateurs(prev => prev.map((f, i) =>
        i === index ? { ...f, imageFile: file, imagePreview: preview } : f
      ));
    } else {
      setFormateurs(prev => prev.map((f, i) =>
        i === index ? { ...f, imageFile: null, imagePreview: "" } : f
      ));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titre.trim()) {
      alert("Titre requis");
      return;
    }

    const formateursData = [];
    for (let i = 0; i < formateurs.length; i++) {
      const f = formateurs[i];
      formateursData.push({
        prenom: (f.prenom && f.prenom.trim() !== "") ? f.prenom.trim() : "",
        nom: (f.nom && f.nom.trim() !== "") ? f.nom.trim() : "",
        domaine: (f.domaine && f.domaine.trim() !== "") ? f.domaine.trim() : "",
        bio: (f.bio && f.bio.trim() !== "") ? f.bio.trim() : "",
      });
    }

    setLoading(true);
    const fd = new FormData();

    fd.append("titre", form.titre);
    if (form.description) fd.append("description", form.description);
    if (form.domaine) fd.append("domaine", form.domaine);
    fd.append("mode", form.mode);
    if (form.duree) fd.append("duree", form.duree);
    if (form.localisation) fd.append("localisation", form.localisation);
    if (form.niveau) fd.append("niveau", form.niveau);
    if (form.lien_formation) fd.append("lien_formation", form.lien_formation);
    if (form.dateDebut) fd.append("dateDebut", form.dateDebut);
    if (form.dateFin) fd.append("dateFin", form.dateFin);
    fd.append("type", form.type);
    fd.append("gratuit", String(form.gratuit));
    if (form.prix && !form.gratuit) fd.append("prix", form.prix);
    fd.append("places_limitees", String(form.places_limitees));
    if (form.places_limitees && form.places_disponibles) fd.append("places_disponibles", form.places_disponibles);
    fd.append("certifiante", String(form.certifiante));
    fd.append("statut", form.statut);
    if (imageFile) fd.append("image", imageFile);
    
    fd.append("formateur_details", JSON.stringify(formateursData));

    for (let i = 0; i < formateurs.length; i++) {
      if (formateurs[i].imageFile) {
        fd.append(`formateur_image_${i}`, formateurs[i].imageFile);
      }
    }

    const url = formation
      ? `${BASE}/formations/admin/${formation.id}`
      : `${BASE}/formations/admin/create`;
    
    try {
      const res = await fetch(url, {
        method: formation ? "PUT" : "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
        body: fd,
      });
      if (res.ok) {
        alert(formation ? "Formation modifiee avec succes !" : "Formation creee avec succes !");
        onSave();
        onClose();
      } else {
        const err = await res.text();
        alert(`Erreur: ${err}`);
      }
    } catch (err) {
      console.error("Erreur reseau:", err);
      alert("Erreur reseau");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 900 }} onClick={(e: any) => e.stopPropagation()}>
        <div style={{ background: `linear-gradient(135deg, ${C.sidebar}, ${C.purple})`, padding: "24px 28px", borderRadius: "20px 20px 0 0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: "rgba(255,255,255,.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, color: "#fff", fontWeight: 700 }}>F</div>
            <div style={{ color: "#fff", fontWeight: 800, fontSize: 18 }}>{formation ? "Modifier" : "Creer"} une formation</div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,.15)", border: "none", borderRadius: 10, width: 36, height: 36, cursor: "pointer", color: "#fff", fontSize: 16 }}>×</button>
        </div>
        <form onSubmit={handleSubmit} style={{ padding: "24px 28px", maxHeight: "72vh", overflowY: "auto" }}>
          <div style={{ marginBottom: 12 }}><label className="lbl">Titre *</label><input className="inp" required value={form.titre} onChange={e => setForm({ ...form, titre: e.target.value })} /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div><label className="lbl">Domaine</label><select className="inp" value={form.domaine} onChange={e => setForm({ ...form, domaine: e.target.value })}><option value="">Selectionner</option>{DOMAINES.map(d => <option key={d}>{d}</option>)}</select></div>
            <div><label className="lbl">Mode</label><select className="inp" value={form.mode} onChange={e => setForm({ ...form, mode: e.target.value })}><option value="en_ligne">En ligne</option><option value="presentiel">Presentiel</option><option value="hybride">Hybride</option></select></div>
            <div><label className="lbl">Duree</label><input className="inp" value={form.duree} onChange={e => setForm({ ...form, duree: e.target.value })} placeholder="Ex: 2 jours"/></div>
            <div><label className="lbl">Niveau</label><select className="inp" value={form.niveau} onChange={e => setForm({ ...form, niveau: e.target.value })}><option value="">Selectionner</option>{["Debutant","Intermediaire","Avance","Tous niveaux"].map(n => <option key={n}>{n}</option>)}</select></div>
          </div>
          <div style={{ marginBottom: 12 }}><label className="lbl">Description</label><textarea className="inp" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
          <div style={{ marginBottom: 16, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 16px", background: "#FAFCFE" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <label className="lbl" style={{ marginBottom: 0 }}>Formateur(s)</label>
              <button type="button" className="btn btn-teal" style={{ fontSize: 12, padding: "5px 12px" }} onClick={addFormateur}>+ Ajouter</button>
            </div>
            {formateurs.map((f, idx) => (
              <div key={idx} style={{ display: "flex", gap: 12, marginBottom: 12, flexWrap: "wrap", borderBottom: idx !== formateurs.length - 1 ? `1px solid ${C.border}` : "none", paddingBottom: 12 }}>
                <input 
                  className="inp" 
                  style={{ flex: 1, minWidth: 100 }} 
                  placeholder="Prenom" 
                  value={f.prenom} 
                  onChange={e => updateFormateur(idx, "prenom", e.target.value)} 
                />
                <input 
                  className="inp" 
                  style={{ flex: 1, minWidth: 100 }} 
                  placeholder="Nom" 
                  value={f.nom} 
                  onChange={e => updateFormateur(idx, "nom", e.target.value)} 
                />
                <input 
                  className="inp" 
                  style={{ flex: 1, minWidth: 100 }} 
                  placeholder="Domaine" 
                  value={f.domaine} 
                  onChange={e => updateFormateur(idx, "domaine", e.target.value)} 
                />
                <textarea 
                  className="inp" 
                  style={{ flex: 2, minWidth: 180 }} 
                  placeholder="Bio" 
                  rows={2} 
                  value={f.bio} 
                  onChange={e => updateFormateur(idx, "bio", e.target.value)} 
                />
                <label className="upload-zone" style={{ width: 80, height: 80, padding: 0, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", background: "#fff" }}>
                  <input type="file" accept="image/*" onChange={e => { const file = e.target.files?.[0]; if (file) handleFormateurImage(idx, file); }} style={{ display: "none" }} />
                  {f.imagePreview ? <img src={f.imagePreview} style={{ width: 60, height: 60, borderRadius: 8, objectFit: "cover" }} alt="" /> : <FaImage style={{ fontSize: 20, color: "#94A3B8" }} />}
                </label>
                {formateurs.length > 1 && (
                  <button type="button" className="btn btn-red" style={{ padding: "6px 10px" }} onClick={() => removeFormateur(idx)}>
                    <FaTrashAlt size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div><label className="lbl">Localisation</label><input className="inp" value={form.localisation} onChange={e => setForm({ ...form, localisation: e.target.value })} /></div>
            <div><label className="lbl">Lien</label><input className="inp" value={form.lien_formation} onChange={e => setForm({ ...form, lien_formation: e.target.value })} /></div>
            <div><label className="lbl">Date debut</label><input className="inp" type="date" value={form.dateDebut} onChange={e => setForm({ ...form, dateDebut: e.target.value })} /></div>
            <div><label className="lbl">Date fin</label><input className="inp" type="date" value={form.dateFin} onChange={e => setForm({ ...form, dateFin: e.target.value })} /></div>
            <div><label className="lbl">Type</label><select className="inp" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}><option value="payant">Payant</option><option value="gratuit">Gratuit</option></select></div>
            <div><label className="lbl">Statut</label><select className="inp" value={form.statut} onChange={e => setForm({ ...form, statut: e.target.value })}><option value="publie">Publie</option><option value="brouillon">Brouillon</option><option value="archive">Archive</option></select></div>
          </div>
          {form.type === "payant" && (
            <div style={{ marginBottom: 12 }}>
              <label className="lbl">Prix (DT)</label>
              <input className="inp" type="number" min="0" value={form.prix} onChange={e => setForm({ ...form, prix: e.target.value })} />
            </div>
          )}
          <div style={{ marginBottom: 12 }}>
            <label className="lbl">Image de couverture</label>
            <label className="upload-zone" style={{ minHeight: 90, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) setImageFile(f); }} style={{ display: "none" }} />
              {imageFile ? <img src={URL.createObjectURL(imageFile)} style={{ maxHeight: 70, borderRadius: 6 }} alt="" /> : (formation?.image ? <img src={`${BASE}/uploads/formations/${formation.image}`} style={{ maxHeight: 70, borderRadius: 6 }} alt="" /> : <div style={{ fontSize: 12, color: C.textSub }}>Importer une image</div>)}
            </label>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, paddingTop: 8, borderTop: `1px solid ${C.border}` }}>
            <button type="button" className="btn btn-gray" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn btn-teal" disabled={loading}>{loading ? "Enregistrement..." : (formation ? "Modifier" : "Creer")}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PodcastFormModal({podcast,onClose,onSave}:any){
  const [loading,setLoading]=useState(false);
  const [form,setForm]=useState({titre:podcast?.titre||"",description:podcast?.description||"",domaine:podcast?.domaine||"",auteur:podcast?.auteur||"",statut:podcast?.statut||"publie",type_media:"video",video_url:podcast?.url_audio||""});
  const [useUrl,setUseUrl]=useState(!!(podcast?.url_audio&&!podcast?.url_audio?.startsWith("podcast-")));
  const [videoFile,setVideoFile]=useState<File|null>(null);
  const [imageFile,setImageFile]=useState<File|null>(null);
  const [imagePreview,setImagePreview]=useState(podcast?.image?`${BASE}/uploads/podcasts-images/${podcast.image}`:"");
  const [mediaName,setMediaName]=useState(podcast?.url_audio||"");
  const DOMAINES=["Marketing Digital","Finance / Comptabilite","Ressources Humaines","Developpement Web / Mobile","Design UI/UX","Strategie Commerciale","Logistique / Supply Chain","Intelligence Artificielle / Data","Management","Communication","Juridique","Autre"];
 
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titre.trim()) { alert("Titre requis"); return; }
    if (!useUrl && !videoFile && !podcast?.url_audio) { alert("Veuillez uploader un fichier video ou fournir un lien"); return; }
    
    setLoading(true);
    const fd = new FormData();
    fd.append("titre", form.titre);
    fd.append("description", form.description || "");
    fd.append("domaine", form.domaine || "");
    fd.append("auteur", form.auteur || "");
    fd.append("statut", form.statut);
    
    if (useUrl && form.video_url.trim()) {
      fd.append("url_audio", form.video_url);
    } else if (videoFile) {
      fd.append("video_file", videoFile);
    }
    
    if (imageFile) fd.append("image_file", imageFile);
    
    const url = podcast ? `${BASE}/admin/podcasts/${podcast.id}` : `${BASE}/admin/podcasts/create`;
    try {
      const res = await fetch(url, {
        method: podcast ? "PUT" : "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
        body: fd
      });
      if (res.ok) {
        onSave();
        onClose();
      } else {
        const err = await res.text();
        alert(`Erreur : ${err || "Sauvegarde echouee"}`);
      }
    } catch {
      alert("Erreur reseau");
    }
    setLoading(false);
  };
  
  return(
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{maxWidth:640}} onClick={(e:any)=>e.stopPropagation()}>
        <div style={{background:`linear-gradient(135deg, ${C.sidebar}, ${C.cyan})`,padding:"24px 28px",borderRadius:"20px 20px 0 0",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",gap:14}}><div style={{width:48,height:48,borderRadius:12,background:"rgba(255,255,255,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,color:"#fff",fontWeight:700}}>P</div><div style={{color:"#fff",fontWeight:800,fontSize:18}}>{podcast?"Modifier":"Ajouter"} un podcast</div></div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.15)",border:"none",borderRadius:10,width:36,height:36,cursor:"pointer",color:"#fff",fontSize:16}}>×</button>
        </div>
        <form onSubmit={handleSubmit} style={{padding:"24px 28px",maxHeight:"80vh",overflowY:"auto"}}>
          <div style={{marginBottom:12}}><label className="lbl">Titre *</label><input className="inp" required value={form.titre} onChange={e=>setForm({...form,titre:e.target.value})}/></div>
          <div style={{marginBottom:12}}><label className="lbl">Description</label><textarea className="inp" rows={3} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
            <div><label className="lbl">Auteur</label><input className="inp" value={form.auteur} onChange={e=>setForm({...form,auteur:e.target.value})}/></div>
            <div><label className="lbl">Domaine</label><select className="inp" value={form.domaine} onChange={e=>setForm({...form,domaine:e.target.value})}><option value="">Selectionner</option>{DOMAINES.map(d=><option key={d}>{d}</option>)}</select></div>
          </div>
          <div style={{marginBottom:16,display:"flex",gap:24,background:"#F8FAFC",borderRadius:10,padding:"10px 14px"}}>
            <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer"}}><input type="radio" checked={!useUrl} onChange={()=>setUseUrl(false)}/><span style={{fontWeight:600}}>Uploader MP4</span></label>
            <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer"}}><input type="radio" checked={useUrl} onChange={()=>setUseUrl(true)}/><span style={{fontWeight:600}}>Lien externe (YouTube...)</span></label>
          </div>
          {!useUrl?(
            <div style={{marginBottom:12}}>
              <label className="lbl">Fichier video (MP4)</label>
              <label className="upload-zone" style={{minHeight:90,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:5}}>
                <input type="file" accept="video/mp4,video/*" onChange={e=>{const f=e.target.files?.[0];if(f){setVideoFile(f);setMediaName(f.name);}}} style={{display:"none"}}/>
                {mediaName?<div style={{fontSize:11,color:C.greenM,fontWeight:600,textAlign:"center",wordBreak:"break-all"}}>{mediaName}</div>:<div style={{fontSize:11,color:C.textSub}}>Cliquer pour selectionner</div>}
              </label>
              {podcast?.url_audio&&!videoFile&&(
                <div style={{marginTop:10,background:"#F0F4F8",borderRadius:9,padding:"8px",border:`1px solid ${C.border}`}}>
                  <div style={{fontSize:11,color:C.textSub,marginBottom:4}}>Fichier actuel</div>
                  <video src={`${BASE}/uploads/podcasts-audio/${podcast.url_audio}`} controls style={{width:"100%",maxHeight:140,borderRadius:6}}/>
                </div>
              )}
            </div>
          ):(
            <div style={{marginBottom:12}}>
              <label className="lbl">Lien URL</label>
              <input className="inp" placeholder="https://www.youtube.com/..." value={form.video_url} onChange={e=>setForm({...form,video_url:e.target.value})}/>
              <div style={{fontSize:11,color:C.textSub,marginTop:4}}>YouTube, Vimeo, SoundCloud, etc.</div>
            </div>
          )}
          <div style={{marginBottom:12}}>
            <label className="lbl">Image de couverture</label>
            <label className="upload-zone" style={{minHeight:80,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:5}}>
              <input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){setImageFile(f);setImagePreview(URL.createObjectURL(f));}}} style={{display:"none"}}/>
              {imagePreview?<img src={imagePreview} style={{maxHeight:60,borderRadius:6}} alt=""/>:<div style={{fontSize:11,color:C.textSub}}>Image de couverture</div>}
            </label>
          </div>
          <div style={{marginBottom:16}}><label className="lbl">Statut</label><select className="inp" value={form.statut} onChange={e=>setForm({...form,statut:e.target.value})}><option value="publie">Publie</option><option value="brouillon">Brouillon</option><option value="archive">Archive</option></select></div>
          <div style={{display:"flex",justifyContent:"flex-end",gap:12,paddingTop:8,borderTop:`1px solid ${C.border}`}}>
            <button type="button" className="btn btn-gray" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn btn-cyan" disabled={loading}>{loading?"Enregistrement...":(podcast?"Modifier":"Creer")}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ArticleFormModal({editingArticle,onClose,onSave,categoriesPredefinies}:any){
  const [form,setForm]=useState<any>({titre:editingArticle?.titre||"",description:editingArticle?.description||"",type:editingArticle?.type||"article",categorie:editingArticle?.categorie||"",statut:editingArticle?.statut||"brouillon",image:editingArticle?.image||"",pdf:editingArticle?.pdf||""});
  const [articleImageFile,setArticleImageFile]=useState<File|null>(null);
  const [articlePdfFile,setArticlePdfFile]=useState<File|null>(null);
  const [imagePreview,setImagePreview]=useState(editingArticle?.image?`${BASE}/uploads/articles-img/${editingArticle.image}`:"");
  const [pdfName,setPdfName]=useState(editingArticle?.pdf||"");
  const [categorieAutre,setCategorieAutre]=useState(!!editingArticle?.categorie&&!categoriesPredefinies.includes(editingArticle?.categorie));
  const [categoriePersonnalise,setCategoriePersonnalise]=useState(!categoriesPredefinies.includes(editingArticle?.categorie||"")?(editingArticle?.categorie||""):"");
  const [uploading,setUploading]=useState(false);
  const handleSubmit=async(e:React.FormEvent)=>{
    e.preventDefault();
    let categorieFinale=form.categorie;
    if(categorieAutre){categorieFinale=categoriePersonnalise;if(!categorieFinale.trim()){alert("Saisissez une categorie");return;}}
    setUploading(true);
    const fd=new FormData();
    Object.entries(form).forEach(([k,v])=>{if(v!==null&&v!==undefined&&k!=="categorie"&&k!=="image"&&k!=="pdf")fd.append(k,String(v));});
    fd.append("categorie",categorieFinale);
    if(articleImageFile)fd.append("image",articleImageFile);
    if(articlePdfFile)fd.append("pdf",articlePdfFile);
    const url=editingArticle?`${BASE}/articles/admin/${editingArticle.id}`:`${BASE}/articles/admin/create`;
    try{const r=await fetch(url,{method:editingArticle?"PUT":"POST",headers:{Authorization:`Bearer ${localStorage.getItem("access_token")}`},body:fd});if(r.ok){onSave();onClose();}else{const err=await r.text();alert(`Erreur : ${err||"Sauvegarde echouee"}`);}}catch{alert("Erreur reseau");}
    setUploading(false);
  };
  return(
    <div className="modal-bg" onClick={onClose}>
      <div style={{background:C.white,borderRadius:20,width:"100%",maxWidth:900,maxHeight:"96vh",overflow:"hidden",display:"flex",flexDirection:"column",boxShadow:"0 28px 70px rgba(0,0,0,.22)"}} onClick={(e:any)=>e.stopPropagation()}>
        <div style={{background:`linear-gradient(135deg, ${C.sidebar}, ${C.blueM})`,padding:"18px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <div style={{width:44,height:44,borderRadius:12,background:"rgba(255,255,255,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,color:"#fff",fontWeight:700}}>A</div>
            <div style={{color:"#fff",fontWeight:800,fontSize:17}}>{editingArticle?"Modifier":"Nouvel article"}</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.15)",border:"none",borderRadius:10,width:36,height:36,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#fff",fontSize:15}}>×</button>
        </div>
        <form onSubmit={handleSubmit} style={{overflowY:"auto",flex:1}}>
          <div style={{padding:"22px 26px"}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 160px 200px 160px",gap:12,marginBottom:16}}>
              <div><label className="lbl">Titre *</label><input className="inp" required value={form.titre} onChange={e=>setForm({...form,titre:e.target.value})}/></div>
              <div><label className="lbl">Type</label><select className="inp" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="article">Article</option><option value="conseil">Conseil</option></select></div>
              <div>
                <label className="lbl">Categorie</label>
                <select className="inp" value={categorieAutre?"Autre":(form.categorie||"")} onChange={e=>{const val=e.target.value;if(val==="Autre"){setCategorieAutre(true);setForm({...form,categorie:""});}else{setCategorieAutre(false);setForm({...form,categorie:val});}}}>
                  <option value="">Selectionner</option>
                  {categoriesPredefinies.map((c:string)=><option key={c}>{c}</option>)}
                  <option value="Autre">Autre...</option>
                </select>
                {categorieAutre&&<input type="text" className="inp" style={{marginTop:6}} placeholder="Categorie personnalisee" value={categoriePersonnalise} onChange={e=>setCategoriePersonnalise(e.target.value)}/>}
              </div>
              <div><label className="lbl">Statut</label><select className="inp" value={form.statut} onChange={e=>setForm({...form,statut:e.target.value})}><option value="brouillon">Brouillon</option><option value="publie">Publie</option></select></div>
            </div>
            <div style={{marginBottom:18}}>
              <label className="lbl">Contenu de l'article *</label>
              <textarea className="inp" rows={10} required value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Redigez le contenu de votre article ici..." style={{resize:"vertical",minHeight:220,fontSize:13.5,lineHeight:1.75}}/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
              <div>
                <label className="lbl">Image de couverture</label>
                <label className="upload-zone" style={{minHeight:90,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:6}}>
                  <input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){setArticleImageFile(f);setImagePreview(URL.createObjectURL(f));}}} style={{display:"none"}}/>
                  {imagePreview?<img src={imagePreview} style={{maxHeight:70,borderRadius:8}} alt=""/>:<div style={{fontSize:12,color:C.textSub}}>Importer une image</div>}
                </label>
              </div>
              <div>
                <label className="lbl">PDF (optionnel)</label>
                <label className="upload-zone" style={{minHeight:90,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:6}}>
                  <input type="file" accept=".pdf" onChange={e=>{const f=e.target.files?.[0];if(f){setArticlePdfFile(f);setPdfName(f.name);}}} style={{display:"none"}}/>
                  {pdfName?<div style={{fontSize:11,color:C.greenM}}>PDF: {pdfName}</div>:<div style={{fontSize:12,color:C.textSub}}>Ajouter un PDF</div>}
                </label>
              </div>
            </div>
          </div>
          <div style={{padding:"14px 26px 18px",borderTop:`1px solid ${C.border}`,display:"flex",gap:10,justifyContent:"flex-end",alignItems:"center",background:"#FAFCFE",flexShrink:0}}>
            <button type="button" className="btn btn-gray" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn btn-teal" disabled={uploading}>{uploading?"Envoi en cours...":(editingArticle?"Enregistrer":"Creer l'article")}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MediaModal({media,onClose,onSave}:any){
  const [loading,setLoading]=useState(false);
  const [form,setForm]=useState({titre:media?.titre||"",description:media?.description||"",url:media?.url||"",emission:media?.emission||"",date_publication:media?.date_publication?.split("T")[0]||new Date().toISOString().split("T")[0],statut:media?.statut||"publie"});
  const [miniatureFile,setMiniatureFile]=useState<File|null>(null);
  const [previewUrl,setPreviewUrl]=useState(media?.miniature?`${BASE}/uploads/medias/${media.miniature}`:"");
  const handleSubmit=async(e:React.FormEvent)=>{
    e.preventDefault();setLoading(true);
    const fd=new FormData();Object.entries(form).forEach(([k,v])=>fd.append(k,String(v)));
    if(miniatureFile)fd.append("miniature_file",miniatureFile);
    const url=media?`${BASE}/admin/medias/${media.id}`:`${BASE}/admin/medias/create`;
    try{const res=await fetch(url,{method:media?"PUT":"POST",headers:{Authorization:`Bearer ${localStorage.getItem("access_token")}`},body:fd});if(res.ok){onSave();onClose();}else alert("Erreur");}catch{alert("Erreur reseau");}
    setLoading(false);
  };
  return(
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{maxWidth:680}} onClick={e=>e.stopPropagation()}>
        <div style={{background:`linear-gradient(135deg, ${C.sidebar}, ${C.red})`,padding:"20px 26px",borderRadius:"20px 20px 0 0",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",gap:12}}><div style={{width:44,height:44,borderRadius:12,background:"rgba(255,255,255,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,color:"#fff",fontWeight:700}}>M</div><div style={{color:"#fff",fontWeight:900,fontSize:18}}>{media?"Modifier":"Ajouter"} un media</div></div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.15)",border:"none",borderRadius:10,width:36,height:36,cursor:"pointer",color:"#fff"}}>×</button>
        </div>
        <form onSubmit={handleSubmit} style={{padding:"24px 28px",maxHeight:"70vh",overflowY:"auto"}}>
          <div style={{marginBottom:12}}><label className="lbl">Titre *</label><input className="inp" required value={form.titre} onChange={e=>setForm({...form,titre:e.target.value})}/></div>
          <div style={{marginBottom:12}}><label className="lbl">Description</label><textarea className="inp" rows={3} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
            <div><label className="lbl">URL</label><input className="inp" value={form.url} onChange={e=>setForm({...form,url:e.target.value})} placeholder="https://..."/></div>
            <div><label className="lbl">Emission</label><input className="inp" value={form.emission} onChange={e=>setForm({...form,emission:e.target.value})}/></div>
            <div><label className="lbl">Date</label><input className="inp" type="date" value={form.date_publication} onChange={e=>setForm({...form,date_publication:e.target.value})}/></div>
            <div><label className="lbl">Statut</label><select className="inp" value={form.statut} onChange={e=>setForm({...form,statut:e.target.value})}><option value="publie">Publie</option><option value="brouillon">Brouillon</option></select></div>
          </div>
          <div style={{marginBottom:12}}>
            <label className="lbl">Miniature</label>
            <label className="upload-zone" style={{minHeight:90,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:6}}>
              <input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){setMiniatureFile(f);setPreviewUrl(URL.createObjectURL(f));}}} style={{display:"none"}}/>
              {previewUrl?<img src={previewUrl} style={{maxHeight:70,borderRadius:8}} alt=""/>:<div style={{fontSize:12,color:C.textSub}}>Cliquer pour importer</div>}
            </label>
          </div>
          <div style={{display:"flex",gap:12,justifyContent:"flex-end",paddingTop:16}}><button type="button" className="btn btn-gray" onClick={onClose}>Annuler</button><button type="submit" className="btn btn-teal" disabled={loading}>{loading?"Enregistrement...":(media?"Modifier":"Creer")}</button></div>
        </form>
      </div>
    </div>
  );
}

function ModalFormationValidation({formation,onClose,onValider,onRefuser}:any){
  if(!formation) return null;
  return(
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{maxWidth:720}} onClick={(e:any)=>e.stopPropagation()}>
        <div style={{background:`linear-gradient(135deg, ${C.sidebar}, ${C.purple})`,padding:"22px 26px",borderRadius:"20px 20px 0 0",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",gap:14}}>
            <div style={{width:52,height:52,borderRadius:12,background:"rgba(109,40,217,.25)",border:`2px solid ${C.purple}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,color:C.purple,fontWeight:700}}>F</div>
            <div><div style={{color:"rgba(255,255,255,.6)",fontSize:10,fontWeight:700,textTransform:"uppercase"}}>Validation formation</div><div style={{color:"#fff",fontWeight:800,fontSize:18}}>{formation.titre}</div></div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.15)",border:"none",borderRadius:10,width:36,height:36,cursor:"pointer",color:"#fff",fontSize:16}}>×</button>
        </div>
        <div style={{padding:"22px 26px",maxHeight:"75vh",overflowY:"auto"}}>
          {formation.image&&<div style={{marginBottom:16,display:"flex",justifyContent:"center"}}><img src={`${BASE}/uploads/formations/${formation.image}`} style={{maxWidth:"100%",maxHeight:180,borderRadius:12,border:`1px solid ${C.border}`}} alt=""/></div>}
          <div style={{background:"#F8FAFC",borderRadius:14,padding:"16px 18px",marginBottom:16,border:`1px solid ${C.border}`}}>
            <div style={{fontWeight:700,fontSize:13,color:C.text,marginBottom:12}}>Details</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              {[
                {label:"Domaine",val:formation.domaine||"—"},
                {label:"Mode",val:formation.mode==="en_ligne"?"En ligne":formation.mode==="presentiel"?"Presentiel":formation.mode||"—"},
                {label:"Duree",val:formation.duree||"—"},
                {label:"Niveau",val:formation.niveau||"—"},
                {label:"Prix",val:formation.gratuit?"Gratuit":formation.prix?`${formation.prix} DT`:"—"},
                {label:"Formateur",val:formation.expert?.user?.prenom?`${formation.expert.user.prenom} ${formation.expert.user.nom}`:"—"},
              ].map((row,i)=>(
                <div key={i} style={{background:C.white,borderRadius:8,padding:"8px 12px",border:`1px solid ${C.purple}25`}}>
                  <div style={{fontSize:9.5,fontWeight:700,color:C.textSub,textTransform:"uppercase",marginBottom:3}}>{row.label}</div>
                  <div style={{fontSize:13,fontWeight:600,color:C.text}}>{row.val}</div>
                </div>
              ))}
            </div>
          </div>
          {formation.description&&<div style={{background:C.white,borderRadius:12,padding:"14px 16px",marginBottom:16,border:`1px solid ${C.border}`}}><p style={{fontSize:13.5,color:"#334155",lineHeight:1.75,margin:0}}>{formation.description}</p></div>}
        </div>
        <div style={{padding:"14px 26px",borderTop:`1px solid ${C.border}`,display:"flex",gap:10,justifyContent:"flex-end",background:"#FAFCFE",borderRadius:"0 0 20px 20px"}}>
          <button className="btn btn-red" onClick={()=>onRefuser(formation.id)}>Refuser</button>
          <button className="btn btn-green" onClick={()=>onValider(formation.id)}>Valider et publier</button>
        </div>
      </div>
    </div>
  );
}

function ModalPodcastValidation({podcast,onClose,onValider,onRefuser}:any){
  if(!podcast) return null;
  
  const isYoutube = podcast.url_audio?.includes('youtube.com/watch') || podcast.url_audio?.includes('youtu.be/');
  const isVimeo = podcast.url_audio?.includes('vimeo.com/');
  const isExternalLink = podcast.url_audio?.startsWith('http') && (isYoutube || isVimeo);
  const isLocalVideo = podcast.url_audio && !isExternalLink;
  
  const getYoutubeEmbedUrl = (url: string) => {
    if (url.includes('youtu.be/')) {
      const id = url.split('youtu.be/')[1]?.split('?')[0];
      return `https://www.youtube.com/embed/${id}`;
    }
    const id = url.split('v=')[1]?.split('&')[0];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  };
  
  const getVimeoEmbedUrl = (url: string) => {
    const id = url.split('vimeo.com/')[1]?.split('?')[0];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  };
  
  return(
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{maxWidth:800}} onClick={(e:any)=>e.stopPropagation()}>
        <div style={{background:`linear-gradient(135deg, ${C.sidebar}, ${C.cyan})`,padding:"22px 26px",borderRadius:"20px 20px 0 0",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",gap:14}}>
            <div style={{width:52,height:52,borderRadius:12,background:"rgba(0,151,167,.25)",border:`2px solid ${C.cyan}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,color:C.cyan,fontWeight:700}}>
              {isYoutube ? "YT" : isVimeo ? "VM" : "V"}
            </div>
            <div>
              <div style={{color:"rgba(255,255,255,.6)",fontSize:10,fontWeight:700,textTransform:"uppercase"}}>
                {isYoutube ? "Validation YouTube" : isVimeo ? "Validation Vimeo" : "Validation video"}
              </div>
              <div style={{color:"#fff",fontWeight:800,fontSize:18}}>{podcast.titre}</div>
            </div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.15)",border:"none",borderRadius:10,width:36,height:36,cursor:"pointer",color:"#fff",fontSize:16}}>×</button>
        </div>
        
        <div style={{padding:"22px 26px",maxHeight:"75vh",overflowY:"auto"}}>
          
          {podcast.url_audio && (
            <div style={{marginBottom:20, background:"#0A0A0A", borderRadius:12, overflow:"hidden"}}>
              {isYoutube ? (
                <iframe
                  src={getYoutubeEmbedUrl(podcast.url_audio)}
                  style={{width:"100%", height:360, border:"none"}}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title={podcast.titre}
                />
              ) : isVimeo ? (
                <iframe
                  src={getVimeoEmbedUrl(podcast.url_audio)}
                  style={{width:"100%", height:360, border:"none"}}
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  title={podcast.titre}
                />
              ) : isLocalVideo ? (
                <video 
                  src={`${BASE}/uploads/podcasts-audio/${podcast.url_audio}`} 
                  controls 
                  style={{width:"100%", maxHeight:360, background:"#000"}}
                />
              ) : (
                <div style={{padding:"40px", textAlign:"center", background:"#F8FAFC"}}>
                  <span style={{color:C.red}}>Lien non supporte :</span> {podcast.url_audio}
                </div>
              )}
            </div>
          )}
          
          {podcast.description && (
            <div style={{background:"#F8FAFC", borderRadius:12, padding:"16px 18px", marginBottom:16, border:`1px solid ${C.border}`}}>
              <div style={{fontSize:11, fontWeight:700, color:C.textSub, textTransform:"uppercase", marginBottom:8}}>Description</div>
              <p style={{fontSize:13.5, color:"#334155", lineHeight:1.65, margin:0}}>{podcast.description}</p>
            </div>
          )}
          
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16}}>
            {podcast.auteur && (
              <div style={{background:"#F8FAFC", borderRadius:10, padding:"12px 14px", border:`1px solid ${C.border}`}}>
                <div style={{fontSize:10, fontWeight:700, color:C.textSub, textTransform:"uppercase", marginBottom:4}}>Auteur / Expert</div>
                <div style={{fontWeight:600, color:C.text}}>{podcast.auteur}</div>
              </div>
            )}
            {podcast.domaine && (
              <div style={{background:"#F8FAFC", borderRadius:10, padding:"12px 14px", border:`1px solid ${C.border}`}}>
                <div style={{fontSize:10, fontWeight:700, color:C.textSub, textTransform:"uppercase", marginBottom:4}}>Domaine</div>
                <div style={{fontWeight:600, color:C.text}}>{podcast.domaine}</div>
              </div>
            )}
          </div>
          
          {podcast.image && (
            <div style={{marginBottom:16}}>
              <div style={{fontSize:10, fontWeight:700, color:C.textSub, textTransform:"uppercase", marginBottom:6}}>Image de couverture</div>
              <img 
                src={`${BASE}/uploads/podcasts-images/${podcast.image}`} 
                style={{maxWidth:"100%", maxHeight:180, borderRadius:10, border:`1px solid ${C.border}`, objectFit:"cover"}} 
                alt=""
              />
            </div>
          )}
          
        </div>
        
        <div style={{padding:"14px 26px", borderTop:`1px solid ${C.border}`, display:"flex", gap:10, justifyContent:"flex-end", background:"#FAFCFE", borderRadius:"0 0 20px 20px"}}>
          <button className="btn btn-red" onClick={()=>onRefuser(podcast.id)}>Refuser</button>
          <button className="btn btn-green" onClick={()=>onValider(podcast.id)}>Valider et publier</button>
        </div>
      </div>
    </div>
  );
}

// ===================== COMPARATEUR MULTI CV AVEC PHOTO ET CERTIFICATIONS =====================
function MultiCVComparator({ experts, onClose, token }: { experts: any[], onClose: () => void, token: string }) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedDomaine, setSelectedDomaine] = useState<string>("");

  // Liste des domaines disponibles (basée sur le profil des experts)
  const domaines = [...new Set(experts.map(e => e.domaine).filter(Boolean))];

  // Filtrer les experts par domaine sélectionné
  const filteredExperts = selectedDomaine
    ? experts.filter(e => e.domaine === selectedDomaine)
    : [];

  // Reset sélection quand le domaine change
  const handleDomaineChange = (val: string) => {
    setSelectedDomaine(val);
    setSelectedIds([]);
    setResults([]);
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredExperts.length) setSelectedIds([]);
    else setSelectedIds(filteredExperts.map(e => e.id));
  };

  const analyseCV = async (expert: any) => {
    if (!expert.cv) return null;
    try {
      const cvRes = await fetch(`${BASE}/uploads/cv/${expert.cv}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const blob = await cvRes.blob();
      const file = new File([blob], expert.cv, { type: "application/pdf" });

      // Appel à /analyze-cv (FastAPI) pour obtenir les infos (dont domaine par mots-clés)
      const fdAnalyze = new FormData();
      fdAnalyze.append("file", file);
      fdAnalyze.append("ville", "");
      fdAnalyze.append("age_min", "18");
      fdAnalyze.append("age_max", "70");
      fdAnalyze.append("exp_min", "0");
      fdAnalyze.append("sexe", "tous");

      const analyzeRes = await fetch(`${FASTAPI_BASE}/analyze-cv`, {
        method: "POST",
        body: fdAnalyze
      });
      if (!analyzeRes.ok) throw new Error("Erreur analyse IA");
      const analyzeData = await analyzeRes.json();
      const infos = analyzeData.infos || {};

      // Score via /score-ml (indicateurs neutres)
      const ville_ok = 1;
      const age = infos.age || 0;
      const age_ok = (age >= 18 && age <= 70) ? 1 : 0;
      const exp_ok = 1;
      const nb_skills = (infos.skills || []).length;
      const sexe_ok = 1;

      const fdScore = new FormData();
      fdScore.append("ville_ok", String(ville_ok));
      fdScore.append("age_ok", String(age_ok));
      fdScore.append("exp_ok", String(exp_ok));
      fdScore.append("nb_skills", String(nb_skills));
      fdScore.append("sexe_ok", String(sexe_ok));

      const scoreRes = await fetch(`${FASTAPI_BASE}/score-ml`, { method: "POST", body: fdScore });
      if (!scoreRes.ok) throw new Error("Modèle ML non disponible");
      const scoreData = await scoreRes.json();

      // Photo
      let photoData = null;
      try {
        const photoFd = new FormData();
        photoFd.append("file", file);
        const photoRes = await fetch(`${FASTAPI_BASE}/extract-photo`, { method: "POST", body: photoFd });
        if (photoRes.ok) photoData = await photoRes.json();
      } catch (err) {
        console.warn("Erreur extraction photo", err);
      }

      // Domaine fiable issu de l'extraction par mots-clés
      const domaine = infos.domaine || "Non détecté";

      return {
        expert,
        infos: { ...infos, domaine },
        scoring: {
          score_final: scoreData.score,
          decision: scoreData.decision,
          details: {
            ville_ok: { points: ville_ok, max: 1, ok: ville_ok === 1 },
            age_ok: { points: age_ok, max: 1, ok: age_ok === 1 },
            exp_ok: { points: exp_ok, max: 1, ok: exp_ok === 1 },
            nb_skills: { points: nb_skills, max: 10, ok: nb_skills > 0 },
            sexe_ok: { points: sexe_ok, max: 1, ok: sexe_ok === 1 },
          }
        },
        photo: photoData
      };
    } catch (err) {
      console.error("Erreur analyse CV", err);
      return null;
    }
  };

  const comparer = async () => {
    if (!selectedDomaine) { alert("Veuillez sélectionner un domaine"); return; }
    if (selectedIds.length === 0) { alert("Sélectionnez au moins un expert"); return; }
    setLoading(true);
    setResults([]);
    setProgress(0);
    const selectedExperts = filteredExperts.filter(e => selectedIds.includes(e.id));
    const analysisResults: any[] = [];
    for (let i = 0; i < selectedExperts.length; i++) {
      const res = await analyseCV(selectedExperts[i]);
      if (res) analysisResults.push(res);
      setProgress(Math.round(((i + 1) / selectedExperts.length) * 100));
    }
    analysisResults.sort((a, b) => (b.scoring?.score_final || 0) - (a.scoring?.score_final || 0));
    setResults(analysisResults);
    setLoading(false);
  };

  const rankLabels = ["1er", "2e", "3e"];

  return (
    <div className="mcc-overlay" onClick={onClose}>
      <div className="mcc-modal" onClick={e => e.stopPropagation()}>
        {/* En-tête */}
        <div className="mcc-header">
          <div>
            <div className="mcc-title">Comparateur de candidatures</div>
            <div className="mcc-subtitle">Analyse automatisée — Gradient Boosting & extraction sémantique</div>
          </div>
          <button onClick={onClose} className="mcc-close">Fermer</button>
        </div>

        <div className="mcc-body">
          {/* Sélection du domaine */}
          <section className="mcc-section">
            <div className="mcc-section-header">
              <div className="mcc-section-title">1. Choisir un domaine</div>
            </div>
            <div style={{ padding: "14px 20px", display: "flex", gap: 8, flexWrap: "wrap" }}>
              {domaines.map(d => (
                <button
                  key={d}
                  onClick={() => handleDomaineChange(d)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "2px",
                    border: `1px solid ${selectedDomaine === d ? "#0F172A" : "#CBD5E1"}`,
                    background: selectedDomaine === d ? "#0F172A" : "transparent",
                    color: selectedDomaine === d ? "#fff" : "#1E293B",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 500,
                    fontFamily: "inherit",
                  }}
                >
                  {d}
                </button>
              ))}
              {domaines.length === 0 && <span style={{ fontSize: 12, color: "#94A3B8" }}>Aucun domaine disponible</span>}
            </div>
          </section>

          {/* Liste des experts (filtrés par domaine) */}
          {selectedDomaine && (
            <section className="mcc-section">
              <div className="mcc-section-header">
                <div className="mcc-section-title">2. Candidats disponibles <span className="mcc-count">{filteredExperts.length}</span></div>
                <button onClick={handleSelectAll} className="mcc-btn-ghost">
                  {selectedIds.length === filteredExperts.length && filteredExperts.length > 0 ? "Désélectionner tout" : "Tout sélectionner"}
                </button>
              </div>
              <div className="mcc-table-wrap">
                <table className="mcc-table">
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}></th>
                      <th>Candidat</th>
                      <th>Domaine (profil)</th>
                      <th>Ville</th>
                      <th>Expérience</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExperts.map(exp => {
                      const isSelected = selectedIds.includes(exp.id);
                      return (
                        <tr
                          key={exp.id}
                          onClick={() => handleToggleSelect(exp.id)}
                          className={`mcc-row${isSelected ? " mcc-row--selected" : ""}`}
                        >
                          <td onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(exp.id)}
                              className="mcc-checkbox"
                            />
                          </td>
                          <td className="mcc-td-name">{exp.user?.prenom} {exp.user?.nom}</td>
                          <td>{exp.domaine || "—"}</td>
                          <td>{detectVille(exp.localisation || "")}</td>
                          <td>{exp.annee_debut_exp ? `${new Date().getFullYear() - exp.annee_debut_exp} ans` : "—"}</td>
                          <td>
                            <span className={`mcc-badge${exp.statut === "valide" ? " mcc-badge--green" : " mcc-badge--amber"}`}>
                              {exp.statut === "valide" ? "Validé" : "En attente"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredExperts.length === 0 && (
                      <tr><td colSpan={6} style={{ textAlign: "center", padding: "24px", color: "#94A3B8" }}>Aucun expert dans ce domaine</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Actions */}
          <div className="mcc-actions">
            {loading && (
              <div className="mcc-progress-bar">
                <div className="mcc-progress-fill" style={{ width: `${progress}%` }} />
              </div>
            )}
            <button
              onClick={comparer}
              disabled={loading || !selectedDomaine || selectedIds.length === 0}
              className={`mcc-btn-primary${loading || !selectedDomaine || selectedIds.length === 0 ? " mcc-btn--disabled" : ""}`}
            >
              {loading
                ? `Analyse en cours — ${progress}%`
                : `Analyser CV${selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}`}
            </button>
          </div>

          {/* Résultats */}
          {results.length > 0 && (
            <section className="mcc-section">
              <div className="mcc-section-title">Classement — {selectedDomaine}</div>
              {results.map((r, idx) => {
                const score = r.scoring?.score_final || 0;
                const decision = r.scoring?.decision || "—";
                const infos = r.infos || {};
                const accepted = decision === "ACCEPTER";
                const hasPhoto = r.photo?.photo_trouvee === true;
                const photoSrc = hasPhoto ? `data:${r.photo.photo_format};base64,${r.photo.photo_base64}` : null;

                return (
                  <div key={idx} className={`mcc-result${idx === 0 ? " mcc-result--top" : ""}`}>
                    <div className="mcc-result-header">
                      <div className="mcc-result-left">
                        <span className="mcc-rank">{idx < 3 ? rankLabels[idx] : `#${idx + 1}`}</span>
                        {photoSrc ? (
                          <img src={photoSrc} alt="Photo" className="mcc-result-photo" />
                        ) : (
                          <div className="mcc-result-photo-placeholder">📷</div>
                        )}
                        <div>
                          <div className="mcc-result-name">{r.expert.user?.prenom} {r.expert.user?.nom}</div>
                          <div className="mcc-result-domain">
                            {infos.domaine ? `Domaine détecté : ${infos.domaine}` : (r.expert.domaine || "Expert")}
                          </div>
                        </div>
                      </div>
                      <div className="mcc-result-right">
                        <span className="mcc-score" style={{ color: score >= 70 ? "#16A34A" : score >= 50 ? "#D97706" : "#DC2626" }}>
                          {score}<span className="mcc-score-max">/100</span>
                        </span>
                        <span className={`mcc-decision${accepted ? " mcc-decision--accept" : " mcc-decision--reject"}`}>
                          {accepted ? "Retenu" : "Non retenu"}
                        </span>
                      </div>
                    </div>
                    <div className="mcc-result-body">
                      <div className="mcc-result-infos">
                        <div className="mcc-result-infos-title">Données extraites</div>
                        <dl className="mcc-dl">
                          {infos.ville && <><dt>Ville</dt><dd>{infos.ville}</dd></>}
                          {infos.age && <><dt>Âge</dt><dd>{infos.age} ans</dd></>}
                          {(infos.experience || infos.experience_totale_ans) && <><dt>Expérience</dt><dd>{infos.experience || infos.experience_totale_ans} ans</dd></>}
                          {infos.sexe && <><dt>Genre</dt><dd>{infos.sexe}</dd></>}
                        </dl>
                      </div>
                      <div className="mcc-result-skills">
                        <div className="mcc-result-infos-title">Compétences</div>
                        <div className="mcc-skills">
                          {(infos.skills || []).slice(0, 8).map((s: string, i: number) => (
                            <span key={i} className="mcc-skill">{s}</span>
                          ))}
                          {(infos.skills || []).length > 8 && (
                            <span className="mcc-skill-more">+{(infos.skills || []).length - 8} autres</span>
                          )}
                        </div>
                      </div>
                      {infos.langues && infos.langues.length > 0 && (
                        <div className="mcc-result-langues">
                          <div className="mcc-result-infos-title">Langues</div>
                          <div className="mcc-skills">
                            {infos.langues.map((l: any, i: number) => (
                              <span key={i} className="mcc-skill">
                                {l.langue}{l.niveau && l.niveau !== "Non spécifié" ? ` (${l.niveau})` : ''}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      </div>

      <style jsx>{`
        .mcc-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.6);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        .mcc-modal {
          background: #FFFFFF;
          border-radius: 4px;
          width: 100%;
          max-width: 1020px;
          max-height: 92vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 8px 32px rgba(15, 23, 42, 0.18);
        }
        .mcc-header {
          background: #0F172A;
          padding: 18px 28px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-shrink: 0;
        }
        .mcc-title {
          color: #F8FAFC;
          font-size: 15px;
          font-weight: 600;
          letter-spacing: 0.01em;
        }
        .mcc-subtitle {
          color: #64748B;
          font-size: 11px;
          margin-top: 2px;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .mcc-close {
          background: transparent;
          border: 1px solid #334155;
          color: #94A3B8;
          font-size: 12px;
          padding: 5px 14px;
          border-radius: 2px;
          cursor: pointer;
          letter-spacing: 0.03em;
          transition: border-color 0.15s, color 0.15s;
        }
        .mcc-close:hover {
          border-color: #94A3B8;
          color: #F1F5F9;
        }
        .mcc-body {
          padding: 24px 28px;
          overflow-y: auto;
          flex: 1;
          background: #F8FAFC;
        }
        .mcc-section {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 4px;
          margin-bottom: 16px;
          overflow: hidden;
        }
        .mcc-section-title {
          font-size: 12px;
          font-weight: 700;
          color: #0F172A;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          padding: 14px 20px;
          border-bottom: 1px solid #F1F5F9;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .mcc-section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 14px 20px;
          border-bottom: 1px solid #F1F5F9;
        }
        .mcc-section-header .mcc-section-title {
          padding: 0;
          border: none;
        }
        .mcc-count {
          display: inline-block;
          background: #F1F5F9;
          color: #475569;
          font-size: 11px;
          font-weight: 600;
          padding: 1px 7px;
          border-radius: 2px;
          letter-spacing: 0.02em;
        }
        .mcc-table-wrap {
          max-height: 280px;
          overflow-y: auto;
        }
        .mcc-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }
        .mcc-table thead tr {
          position: sticky;
          top: 0;
          background: #F8FAFC;
          z-index: 1;
        }
        .mcc-table th {
          padding: 9px 16px;
          text-align: left;
          font-size: 11px;
          font-weight: 700;
          color: #64748B;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          border-bottom: 1px solid #E2E8F0;
        }
        .mcc-row {
          cursor: pointer;
          border-bottom: 1px solid #F1F5F9;
          transition: background 0.1s;
        }
        .mcc-row:hover {
          background: #F8FAFC;
        }
        .mcc-row--selected {
          background: #F0FDF4;
        }
        .mcc-row--selected:hover {
          background: #DCFCE7;
        }
        .mcc-table td {
          padding: 9px 16px;
          color: #1E293B;
          vertical-align: middle;
        }
        .mcc-td-name {
          font-weight: 500;
        }
        .mcc-checkbox {
          accent-color: #0F172A;
          width: 14px;
          height: 14px;
          cursor: pointer;
        }
        .mcc-badge {
          display: inline-block;
          padding: 2px 9px;
          border-radius: 2px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.03em;
          text-transform: uppercase;
        }
        .mcc-badge--green {
          background: #DCFCE7;
          color: #166534;
        }
        .mcc-badge--amber {
          background: #FEF9C3;
          color: #854D0E;
        }
        .mcc-btn-ghost {
          background: transparent;
          border: 1px solid #CBD5E1;
          color: #475569;
          font-size: 12px;
          padding: 5px 14px;
          border-radius: 2px;
          cursor: pointer;
          letter-spacing: 0.02em;
          transition: border-color 0.15s, color 0.15s;
        }
        .mcc-btn-ghost:hover {
          border-color: #0F172A;
          color: #0F172A;
        }
        .mcc-actions {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 10px;
          margin-bottom: 16px;
        }
        .mcc-btn-primary {
          background: #0F172A;
          color: #F8FAFC;
          border: none;
          border-radius: 2px;
          padding: 10px 24px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          letter-spacing: 0.03em;
          transition: background 0.15s;
        }
        .mcc-btn-primary:hover:not(.mcc-btn--disabled) {
          background: #1E293B;
        }
        .mcc-btn--disabled {
          background: #CBD5E1;
          cursor: not-allowed;
        }
        .mcc-progress-bar {
          width: 100%;
          height: 2px;
          background: #E2E8F0;
          border-radius: 1px;
          overflow: hidden;
        }
        .mcc-progress-fill {
          height: 100%;
          background: #0F172A;
          border-radius: 1px;
          transition: width 0.3s ease;
        }
        .mcc-empty {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 4px;
          padding: 36px;
          text-align: center;
          margin-bottom: 16px;
        }
        .mcc-empty-title {
          font-size: 14px;
          font-weight: 600;
          color: #0F172A;
          margin-bottom: 4px;
        }
        .mcc-empty-sub {
          font-size: 12px;
          color: #64748B;
        }
        .mcc-result {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 4px;
          margin-bottom: 10px;
          overflow: hidden;
        }
        .mcc-result--top {
          border-color: #0F172A;
        }
        .mcc-result-header {
          padding: 14px 20px;
          border-bottom: 1px solid #F1F5F9;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
        }
        .mcc-result--top .mcc-result-header {
          background: #F8FAFC;
        }
        .mcc-result-left {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .mcc-rank {
          font-size: 11px;
          font-weight: 700;
          color: #64748B;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          min-width: 28px;
        }
        .mcc-result--top .mcc-rank {
          color: #0F172A;
        }
        .mcc-result-photo {
          width: 44px;
          height: 44px;
          border-radius: 2px;
          object-fit: cover;
          border: 1px solid #E2E8F0;
          background: #F8FAFC;
        }
        .mcc-result-photo-placeholder {
          width: 44px;
          height: 44px;
          border-radius: 2px;
          background: #F1F5F9;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          color: #94A3B8;
          border: 1px solid #E2E8F0;
        }
        .mcc-result-name {
          font-size: 15px;
          font-weight: 600;
          color: #0F172A;
        }
        .mcc-result-domain {
          font-size: 12px;
          color: #64748B;
          margin-top: 1px;
        }
        .mcc-result-right {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .mcc-score {
          font-size: 22px;
          font-weight: 700;
        }
        .mcc-score-max {
          font-size: 13px;
          font-weight: 400;
          color: #94A3B8;
          margin-left: 2px;
        }
        .mcc-decision {
          display: inline-block;
          padding: 3px 11px;
          border-radius: 2px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }
        .mcc-decision--accept {
          background: #DCFCE7;
          color: #166534;
        }
        .mcc-decision--reject {
          background: #FEE2E2;
          color: #991B1B;
        }
        .mcc-result-body {
          padding: 16px 20px;
          display: flex;
          flex-wrap: wrap;
          gap: 24px;
        }
        .mcc-result-infos {
          flex: 1;
          min-width: 180px;
        }
        .mcc-result-langues {
          flex: 1;
          min-width: 180px;
        }
        .mcc-result-infos-title {
          font-size: 11px;
          font-weight: 700;
          color: #64748B;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          margin-bottom: 10px;
        }
        .mcc-dl {
          display: grid;
          grid-template-columns: auto 1fr;
          gap: 4px 12px;
          margin: 0;
        }
        .mcc-dl dt {
          font-size: 12px;
          font-weight: 600;
          color: #475569;
        }
        .mcc-dl dd {
          font-size: 12px;
          color: #1E293B;
          margin: 0;
        }
        .mcc-result-skills {
          flex: 2;
          min-width: 200px;
        }
        .mcc-skills {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .mcc-skill {
          background: #F1F5F9;
          color: #334155;
          padding: 3px 9px;
          border-radius: 2px;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.02em;
        }
        .mcc-skill-more {
          font-size: 11px;
          color: #94A3B8;
          padding: 3px 0;
        }
      `}</style>
    </div>
  );
}
// ===================== VUES PRINCIPALES =====================
function UtilisateursView({ startups, experts, onValiderStartup, onRefuserStartup, onValiderExpert, onRefuserExpert, onSetSelectedStartup, onSetSelectedExpert, modificationsAtt, onValiderModification, onRefuserModification, token }: any) {
  const [subTab, setSubTab] = useState<"startups" | "experts">("startups");
  const [showCVComparator, setShowCVComparator] = useState(false);
  const enAttenteStartups = startups.filter((s: any) => s.statut === "en_attente");
  const enAttenteExperts = experts.filter((e: any) => e.statut === "en_attente");

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "2px", marginBottom: 4 }}>Gestion des comptes</div>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Utilisateurs</h1>
      </div>
      <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,.04)" }}>
        <div style={{ display: "flex", borderBottom: `1px solid ${C.border}` }}>
          <button onClick={() => setSubTab("startups")} style={{ flex: 1, padding: "14px 22px", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: subTab === "startups" ? 700 : 500, color: subTab === "startups" ? C.text : C.textSub, background: subTab === "startups" ? C.white : "#FAFCFE", borderBottom: subTab === "startups" ? `2px solid ${C.orange}` : "2px solid transparent", display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
            Startups
            {enAttenteStartups.length > 0 && <span style={{ background: C.orange, color: "#fff", borderRadius: 99, padding: "2px 9px", fontSize: 11, fontWeight: 700 }}>{enAttenteStartups.length}</span>}
          </button>
          <button onClick={() => setSubTab("experts")} style={{ flex: 1, padding: "14px 22px", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: subTab === "experts" ? 700 : 500, color: subTab === "experts" ? C.text : C.textSub, background: subTab === "experts" ? C.white : "#FAFCFE", borderBottom: subTab === "experts" ? `2px solid ${C.teal}` : "2px solid transparent", display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
            Experts
            {enAttenteExperts.length > 0 && <span style={{ background: C.teal, color: "#fff", borderRadius: 99, padding: "2px 9px", fontSize: 11, fontWeight: 700 }}>{enAttenteExperts.length}</span>}
          </button>
        </div>
        <div style={{ padding: "20px" }}>
          {subTab === "experts" && (
            <div style={{ marginBottom: 16, display: "flex", justifyContent: "flex-end" }}>
              <button className="btn btn-teal" onClick={() => setShowCVComparator(true)} style={{ gap: 8 }}>
                <FaBalanceScale /> Comparer les CVs des experts
              </button>
            </div>
          )}
          {modificationsAtt.length > 0 && subTab === "experts" && (
            <div style={{ background: C.amberL, border: `1px solid ${C.amber}55`, borderRadius: 14, padding: "16px 20px", marginBottom: 18 }}>
              <div style={{ fontWeight: 700, color: "#92400E", fontSize: 13.5, marginBottom: 11 }}>Modifications en attente ({modificationsAtt.length})</div>
              {modificationsAtt.map((e: any) => (
                <div key={e.id} style={{ background: C.white, borderRadius: 10, padding: "11px 13px", marginBottom: 7, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}><Avatar prenom={e.user?.prenom} nom={e.user?.nom} size={34} color={C.amber} /><div><div style={{ fontWeight: 600, fontSize: 13 }}>{e.user?.prenom} {e.user?.nom}</div><div style={{ fontSize: 11, color: C.textSub }}>{e.user?.email}</div></div></div>
                  <div style={{ display: "flex", gap: 6 }}><button className="btn btn-green" style={{ fontSize: 12 }} onClick={() => onValiderModification(e.id)}>Valider</button><button className="btn btn-red" style={{ fontSize: 12 }} onClick={() => onRefuserModification(e.id)}>Refuser</button><button className="btn btn-blue" style={{ fontSize: 12 }} onClick={() => onSetSelectedExpert(e)}>Voir</button></div>
                </div>
              ))}
            </div>
          )}
     {subTab === "startups" && (
  <DataTable
    title={`Startups — ${startups.length} total · ${enAttenteStartups.length} en attente`}
    columns={[
      { key: "user.prenom", label: "Responsable", sortable: true },
      { key: "user.email", label: "Email" },
      { key: "nom_startup", label: "Startup", sortable: true },
      { key: "secteur", label: "Secteur", sortable: true },
      { key: "localisation", label: "Localisation", sortable: true },
      { key: "taille", label: "Taille" },
      { key: "statut", label: "Statut", sortable: true },
      { key: "actions", label: "Actions" }
    ]}
    data={startups}
    searchKeys={["user.prenom", "user.nom", "user.email", "nom_startup", "secteur", "localisation"]}
    filters={[
      { key: "statut", label: "Filtrer", options: [
        { value: "valide", label: "Valide" },
        { value: "en_attente", label: "En attente" },
        { value: "refuse", label: "Refusé" }
      ] }
    ]}
    renderRow={(s: any) => {
      const photoUrl = s.photo ? `${BASE}/uploads/photos/${s.photo}` : null;
      return (
        <tr key={s.id}>
          <td>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <Avatar 
                prenom={s.user?.prenom} 
                nom={s.user?.nom} 
                photo={photoUrl} 
                size={32} 
                color={C.orange} 
              />
              <span style={{ fontWeight: 600, fontSize: 13 }}>
                {s.user?.prenom} {s.user?.nom}
              </span>
            </div>
          </td>
          <td style={{ color: C.textSub, fontSize: 12 }}>{s.user?.email}</td>
          <td style={{ fontWeight: 600 }}>{s.nom_startup || "—"}</td>
          <td>
            <span style={{ 
              background: `${C.orange}12`, 
              color: C.orange, 
              borderRadius: 6, 
              padding: "2px 9px", 
              fontSize: 12, 
              fontWeight: 600 
            }}>
              {s.secteur || "—"}
            </span>
          </td>
          <td style={{ color: C.textSub, fontSize: 12 }}>
            {s.localisation || s.user?.localisation || "—"}
          </td>
          <td style={{ color: C.textSub }}>{s.taille || "—"}</td>
          <td><StatusBadge statut={s.statut} /></td>
          <td>
            <div style={{ display: "flex", gap: 5 }}>
              <button 
                className="btn btn-blue" 
                style={{ fontSize: 12, padding: "5px 11px" }} 
                onClick={() => onSetSelectedStartup(s)}
              >
                Voir
              </button>
              {s.statut === "en_attente" && (
                <>
                  <button 
                    className="btn btn-green" 
                    style={{ fontSize: 12, padding: "5px 9px" }} 
                    onClick={() => onValiderStartup(s.id)}
                  >
                    Valider
                  </button>
                  <button 
                    className="btn btn-red" 
                    style={{ fontSize: 12, padding: "5px 9px" }} 
                    onClick={() => onRefuserStartup(s.id)}
                  >
                    Refuser
                  </button>
                </>
              )}
            </div>
          </td>
        </tr>
      );
    }}
    emptyText="Aucune startup"
  />
)}

{subTab === "experts" && (
  <DataTable
    title={`Experts — ${experts.length} total · ${enAttenteExperts.length} en attente`}
    columns={[
      { key: "user.prenom", label: "Expert", sortable: true },
      { key: "user.email", label: "Email", sortable: true },
      { key: "domaine", label: "Domaine", sortable: true },
      { key: "localisation", label: "Localisation" },
      { key: "statut", label: "Statut", sortable: true },
      { key: "actions", label: "Actions" }
    ]}
    data={experts}
    searchKeys={["user.prenom", "user.nom", "user.email", "domaine", "localisation"]}
    filters={[
      { key: "statut", label: "Filtrer", options: [
        { value: "valide", label: "Valide" },
        { value: "en_attente", label: "En attente" },
        { value: "refuse", label: "Refusé" }
      ] }
    ]}
    renderRow={(e: any) => {
      const photoUrl = e.photo ? `${BASE}/uploads/photos/${e.photo}` : null;
      return (
        <tr key={e.id}>
          <td>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <Avatar 
                prenom={e.user?.prenom} 
                nom={e.user?.nom} 
                photo={photoUrl} 
                size={32} 
                color={C.teal} 
              />
              <div style={{ fontWeight: 600, fontSize: 13 }}>
                {e.user?.prenom} {e.user?.nom}
              </div>
            </div>
          </td>
          <td style={{ color: C.textSub, fontSize: 12 }}>{e.user?.email}</td>
          <td>
            <span style={{ 
              background: `${C.teal}12`, 
              color: C.tealD, 
              borderRadius: 6, 
              padding: "2px 9px", 
              fontSize: 12, 
              fontWeight: 600 
            }}>
              {e.domaine || "—"}
            </span>
          </td>
          <td style={{ color: C.textSub, fontSize: 12 }}>{e.localisation || "—"}</td>
          <td><StatusBadge statut={e.statut} /></td>
          <td>
            <div style={{ display: "flex", gap: 5 }}>
              <button 
                className="btn btn-blue" 
                style={{ fontSize: 12, padding: "5px 11px" }} 
                onClick={() => onSetSelectedExpert(e)}
              >
                Voir
              </button>
              {e.statut === "en_attente" && (
                <>
                  <button 
                    className="btn btn-green" 
                    style={{ fontSize: 12, padding: "5px 9px" }} 
                    onClick={() => onValiderExpert(e.id)}
                  >
                    Valider
                  </button>
                  <button 
                    className="btn btn-red" 
                    style={{ fontSize: 12, padding: "5px 9px" }} 
                    onClick={() => onRefuserExpert(e.id)}
                  >
                    Refuser
                  </button>
                </>
              )}
            </div>
          </td>
        </tr>
      );
    }}
    emptyText="Aucun expert"
  />
)}
        </div>
      </div>
      {showCVComparator && <MultiCVComparator experts={experts} token={token} onClose={() => setShowCVComparator(false)} />}
    </div>
  );
}

function DemandesStartupsView({ demandes, experts, onOpenDemande, onLoadDevisForDemande }: any) {
  const [serviceFilter, setServiceFilter] = useState<string>("all");
  const countByService = (key: string) => {
    if (key === "all") return demandes.length;
    return demandes.filter((d: any) => normalizeService(d.service) === key).length;
  };
  const demandesFiltrees = serviceFilter === "all" ? demandes : demandes.filter((d: any) => normalizeService(d.service) === serviceFilter);

  // Fonction pour extraire le nom de la startup depuis la demande
  const getStartupName = (demande: any): string => {
    // Priorité 1 : objet startup directement associé à la demande
    if (demande.startup?.nom_startup) return demande.startup.nom_startup;
    // Priorité 2 : startup attachée à l'utilisateur
    if (demande.user?.startup?.nom_startup) return demande.user.startup.nom_startup;
    // Priorité 3 : champ plat (si l'API le fournit)
    if (demande.startup_nom) return demande.startup_nom;
    // Sinon on retourne un tiret
    return "—";
  };

  return (
    <div>
      <div style={{ marginBottom: 22 }}><div style={{ fontSize: 10, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "2px", marginBottom: 4 }}>Gestion des demandes</div><h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Demandes de services (Startups)</h1></div>
      <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,.04)" }}>
        <div style={{ padding: "14px 18px 0", borderBottom: `1px solid ${C.border}`, background: "#FAFCFE" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.textSub, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 10 }}>Filtrer par service</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingBottom: 14 }}>
            {SERVICE_FILTERS.map(sf => {
              const count = countByService(sf.key);
              const isActive = serviceFilter === sf.key;
              let color = C.teal;
              if (sf.key === "consulting") color = C.purple;
              else if (sf.key === "audit-sur-site") color = C.orange;
              else if (sf.key === "nos-plateformes") color = C.blueM;
              else if (sf.key === "formation-sur-mesure") color = C.amber;
              else if (sf.key === "formation-existante") color = C.green;
              return (
                <button key={sf.key} onClick={() => setServiceFilter(sf.key)} style={{ padding: "7px 14px", border: `1px solid ${isActive ? color : C.border}`, borderRadius: 10, background: isActive ? `${color}10` : C.white, color: isActive ? color : C.textSub, fontWeight: isActive ? 600 : 500, cursor: "pointer", fontSize: 12.5, fontFamily: "inherit", display: "flex", alignItems: "center", gap: 7, transition: "all .15s" }}>
                  <span>{sf.label}</span>
                  <span style={{ background: isActive ? color : "#E5E7EB", color: isActive ? "#fff" : C.textSub, borderRadius: 99, padding: "1px 7px", fontSize: 10.5, fontWeight: 700, minWidth: 20, textAlign: "center" }}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div style={{ padding: "14px 18px" }}>
          <DataTable
            title={`Demandes de service${serviceFilter !== "all" ? ` — ${SERVICE_FILTERS.find(s => s.key === serviceFilter)?.label}` : ""} (${demandesFiltrees.length})`}
            columns={[
              { key: "service", label: "Service", sortable: true },
              { key: "user.prenom", label: "Client", sortable: true },
              { key: "startup_nom", label: "Startup", sortable: true },   // clé virtuelle pour le tri (si besoin)
              { key: "statut", label: "Statut", sortable: true },
              { key: "createdAt", label: "Date", sortable: true },
              { key: "actions", label: "" }
            ]}
            data={demandesFiltrees}
            searchKeys={["service", "user.prenom", "user.nom", "startup.nom_startup", "startup_nom"]} // inclure les chemins possibles
            filters={[{ key: "statut", label: "Filtrer par statut", options: [{ value: "en_attente", label: "En attente" }, { value: "notifie_experts", label: "Experts notifies" }, { value: "devis_envoye", label: "Devis envoye" }, { value: "acceptee", label: "Acceptee" }, { value: "refusee", label: "Refusee" }] }]}
            renderRow={(d: any) => {
              const svcNorm = normalizeService(d.service);
              let svcColor = C.teal;
              if (svcNorm === "consulting") svcColor = C.purple;
              else if (svcNorm === "audit-sur-site") svcColor = C.orange;
              else if (svcNorm === "nos-plateformes") svcColor = C.blueM;
              else if (svcNorm === "formation-sur-mesure") svcColor = C.amber;
              else if (svcNorm === "formation-existante") svcColor = C.green;

              // Récupération du nom de startup
              const startupName = getStartupName(d);

              return (
                <tr key={d.id}>
                  <td>
                    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                      <span style={{ background: `${svcColor}14`, color: svcColor, borderRadius: 6, padding: "3px 10px", fontSize: 12, fontWeight: 600, display: "inline-block" }}>
                        {getServiceLabel(d.service)}
                      </span>
                      {svcNorm === "formation-sur-mesure" && <span style={{ fontSize: 10, color: C.amber, fontWeight: 600 }}>Expert requis</span>}
                      {svcNorm === "formation-existante" && d.formation?.places_limitees && (
                        <span style={{ fontSize: 10, color: C.green, fontWeight: 600 }}>
                          {d.formation.places_disponibles > 0 ? `${d.formation.places_disponibles} place(s)` : "Complet"}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Avatar prenom={d.user?.prenom} nom={d.user?.nom} size={30} color={C.blueM} />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{d.user?.prenom} {d.user?.nom}</div>
                        <div style={{ fontSize: 11, color: C.textSub }}>{d.user?.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{startupName}</td>
                  <td><StatusBadge statut={d.statut} /></td>
                  <td style={{ color: C.textSub, fontSize: 12 }}>{new Date(d.createdAt).toLocaleDateString("fr-FR")}</td>
                  <td><button className="btn btn-teal" style={{ fontSize: 12, padding: "6px 13px" }} onClick={() => onOpenDemande(d)}>Voir</button></td>
                </tr>
              );
            }}
            emptyText="Aucune demande de service"
          />
        </div>
      </div>
    </div>
  );
}

function PropositionExpertView({ formationsEnAttente, podcastsEnAttente, onExaminerFormation, onValiderFormation, onRefuserFormation, onExaminerPodcast, onValiderPodcast, onRefuserPodcast }: any) {
  const [subTab, setSubTab] = useState<"formations" | "podcasts">("formations");

  // Extraction ultra-robuste du nom de l'expert (jamais la description)
  const getExpertName = (item: any): string => {
    if (!item) return "—";
    
    // On cherche d'abord dans l'objet expert
    const expert = item.expert;
    if (expert) {
      // Cas expert.user
      if (expert.user) {
        const name = `${expert.user.prenom || ''} ${expert.user.nom || ''}`.trim();
        if (name) return name;
        if (expert.user.name) return expert.user.name;
      }
      // Cas expert direct avec prenom/nom
      const directName = `${expert.prenom || ''} ${expert.nom || ''}`.trim();
      if (directName) return directName;
      // Cas expert.name / fullName / full_name
      if (expert.name) return expert.name;
      if (expert.fullName) return expert.fullName;
      if (expert.full_name) return expert.full_name;
      // Si l'expert a un email, on prend la partie avant @
      if (expert.email) return expert.email.split('@')[0];
      if (expert.user?.email) return expert.user.email.split('@')[0];
    }
    
    // Si pas d'objet expert, on regarde dans l'item directement (cas où l'expert est l'utilisateur)
    if (item.user) {
      const userName = `${item.user.prenom || ''} ${item.user.nom || ''}`.trim();
      if (userName) return userName;
      if (item.user.name) return item.user.name;
      if (item.user.email) return item.user.email.split('@')[0];
    }
    
    // Pour les podcasts, le champ auteur peut contenir le nom
    if (item.auteur && typeof item.auteur === 'string') {
      return item.auteur;
    }
    
    // Dernier recours : email direct
    if (item.email) return item.email.split('@')[0];
    if (expert?.email) return expert.email.split('@')[0];
    
    // Fallback sur ID
    if (expert?.id) return `Expert #${expert.id}`;
    if (item.expert_id) return `Expert #${item.expert_id}`;
    if (item.id) return `Expert #${item.id}`;
    
    return "—";
  };

  const getExpertEmail = (item: any): string => {
    if (!item) return "";
    const expert = item.expert;
    if (expert?.user?.email) return expert.user.email;
    if (expert?.email) return expert.email;
    if (item.user?.email) return item.user.email;
    if (item.email) return item.email;
    return "";
  };

  const getDate = (item: any): string => {
    const d = item.createdAt || item.created_at || item.date_creation;
    return d ? new Date(d).toLocaleDateString("fr-FR") : "—";
  };

  const getDomaine = (item: any): string => {
    return item.domaine || item.expert?.domaine || "—";
  };

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "2px", marginBottom: 4 }}>
          Contenu proposé par les experts
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Propositions à valider</h1>
      </div>

      <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,.04)" }}>
        <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, background: "#FAFCFE" }}>
          <button
            onClick={() => setSubTab("formations")}
            style={{
              flex: 1,
              padding: "14px 22px",
              border: "none",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 14,
              fontWeight: subTab === "formations" ? 700 : 500,
              color: subTab === "formations" ? C.text : C.textSub,
              background: subTab === "formations" ? C.white : "transparent",
              borderBottom: subTab === "formations" ? `2px solid ${C.purple}` : "2px solid transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10
            }}
          >
            Formations
            {formationsEnAttente.length > 0 && (
              <span style={{ background: C.purple, color: "#fff", borderRadius: 99, padding: "2px 9px", fontSize: 11, fontWeight: 700 }}>
                {formationsEnAttente.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setSubTab("podcasts")}
            style={{
              flex: 1,
              padding: "14px 22px",
              border: "none",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 14,
              fontWeight: subTab === "podcasts" ? 700 : 500,
              color: subTab === "podcasts" ? C.text : C.textSub,
              background: subTab === "podcasts" ? C.white : "transparent",
              borderBottom: subTab === "podcasts" ? `2px solid ${C.cyan}` : "2px solid transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10
            }}
          >
            Podcasts & vidéos
            {podcastsEnAttente.length > 0 && (
              <span style={{ background: C.cyan, color: "#fff", borderRadius: 99, padding: "2px 9px", fontSize: 11, fontWeight: 700 }}>
                {podcastsEnAttente.length}
              </span>
            )}
          </button>
        </div>

        <div style={{ padding: "20px" }}>
          {subTab === "formations" && (
            formationsEnAttente.length === 0 ? (
              <div style={{ textAlign: "center", padding: "56px 0", color: C.textSub }}>
                <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Aucune formation en attente</div>
                <div style={{ fontSize: 12.5 }}>Les formations soumises par les experts apparaîtront ici.</div>
              </div>
            ) : (
              <DataTable
                title={`Formations à valider (${formationsEnAttente.length})`}
                columns={[
                  { key: "titre", label: "Formation", sortable: true },
                  { key: "expert_nom", label: "Expert", sortable: true },
                  { key: "domaine", label: "Domaine", sortable: true },
                  { key: "date", label: "Date de soumission", sortable: true },
                  { key: "actions", label: "" }
                ]}
                data={formationsEnAttente.map(f => ({
                  ...f,
                  expert_nom: getExpertName(f),
                  expert_email: getExpertEmail(f),
                  domaine_display: getDomaine(f),
                  date_display: getDate(f)
                }))}
                searchKeys={["titre", "expert_nom", "expert_email", "domaine_display"]}
                filters={[
                  { key: "domaine_display", label: "Domaine", options: [...new Set(formationsEnAttente.map(f => getDomaine(f)).filter(d => d !== "—"))].map(d => ({ value: d, label: d })) }
                ]}
                renderRow={(f: any) => (
                  <tr key={f.id}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{f.titre}</div>
                      <div style={{ fontSize: 11, color: C.textSub }}>{f.domaine_display}</div>
                    </td>
                    <td>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 13 }}>{f.expert_nom}</div>
                        {f.expert_email && <div style={{ fontSize: 11, color: C.textSub }}>{f.expert_email}</div>}
                      </div>
                    </td>
                    <td><span style={{ background: `${C.purple}12`, color: C.purple, borderRadius: 6, padding: "2px 9px", fontSize: 12 }}>{f.domaine_display}</span></td>
                    <td style={{ color: C.textSub, fontSize: 12 }}>{f.date_display}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button className="btn btn-blue" style={{ fontSize: 11, padding: "5px 10px" }} onClick={() => onExaminerFormation(f)}>Examiner</button>
                        <button className="btn btn-green" style={{ fontSize: 11, padding: "5px 10px" }} onClick={() => onValiderFormation(f.id)}>Valider</button>
                        <button className="btn btn-red" style={{ fontSize: 11, padding: "5px 10px" }} onClick={() => onRefuserFormation(f.id)}>Refuser</button>
                      </div>
                    </td>
                  </tr>
                )}
                emptyText="Aucune formation en attente"
              />
            )
          )}

          {subTab === "podcasts" && (
            podcastsEnAttente.length === 0 ? (
              <div style={{ textAlign: "center", padding: "56px 0", color: C.textSub }}>
                <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Aucun podcast/vidéo en attente</div>
                <div style={{ fontSize: 12.5 }}>Les contenus vidéo soumis par les experts apparaîtront ici.</div>
              </div>
            ) : (
              <DataTable
                title={`Podcasts & vidéos à valider (${podcastsEnAttente.length})`}
                columns={[
                  { key: "titre", label: "Titre", sortable: true },
                  { key: "expert_nom", label: "Expert", sortable: true },
                  { key: "domaine", label: "Domaine", sortable: true },
                  { key: "format", label: "Format" },
                  { key: "date", label: "Date de soumission", sortable: true },
                  { key: "actions", label: "" }
                ]}
                data={podcastsEnAttente.map(p => ({
                  ...p,
                  expert_nom: getExpertName(p),
                  expert_email: getExpertEmail(p),
                  domaine_display: getDomaine(p),
                  date_display: getDate(p),
                  format_label: p.url_audio?.startsWith('http') ? "Lien externe" : "Fichier MP4"
                }))}
                searchKeys={["titre", "expert_nom", "expert_email", "domaine_display"]}
                filters={[
                  { key: "domaine_display", label: "Domaine", options: [...new Set(podcastsEnAttente.map(p => getDomaine(p)).filter(d => d !== "—"))].map(d => ({ value: d, label: d })) }
                ]}
                renderRow={(p: any) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{p.titre}</div>
                      <div style={{ fontSize: 11, color: C.textSub }}>{p.domaine_display}</div>
                    </td>
                    <td>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 13 }}>{p.expert_nom}</div>
                        {p.expert_email && <div style={{ fontSize: 11, color: C.textSub }}>{p.expert_email}</div>}
                      </div>
                    </td>
                    <td><span style={{ background: `${C.cyan}12`, color: C.cyan, borderRadius: 6, padding: "2px 9px", fontSize: 12 }}>{p.domaine_display}</span></td>
                    <td><span style={{ fontSize: 12, color: C.textSub }}>{p.format_label}</span></td>
                    <td style={{ color: C.textSub, fontSize: 12 }}>{p.date_display}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button className="btn btn-blue" style={{ fontSize: 11, padding: "5px 10px" }} onClick={() => onExaminerPodcast(p)}>Examiner</button>
                        <button className="btn btn-green" style={{ fontSize: 11, padding: "5px 10px" }} onClick={() => onValiderPodcast(p.id)}>Valider</button>
                        <button className="btn btn-red" style={{ fontSize: 11, padding: "5px 10px" }} onClick={() => onRefuserPodcast(p.id)}>Refuser</button>
                      </div>
                    </td>
                  </tr>
                )}
                emptyText="Aucun podcast en attente"
              />
            )
          )}
        </div>
      </div>
    </div>
  );
}
function ContenuAccueilView({ token, articles, medias, onPublierArticle, onSupprimerArticle, onEditArticle, onAddArticle, onEditMedia, onSupprimerMedia, onAddMedia }: any) {
  const [subTab, setSubTab] = useState<"blog" | "media" | "pages">("blog");
  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "2px", marginBottom: 4 }}>Gestion du contenu</div>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Contenu d'accueil de la plateforme</h1>
      </div>
      <div style={{ display: "flex", gap: 4, background: "#fff", borderRadius: 14, border: `1px solid ${C.border}`, padding: "6px", marginBottom: 28, width: "fit-content" }}>
        <button onClick={() => setSubTab("blog")} style={{ padding: "10px 24px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, fontWeight: subTab === "blog" ? 700 : 500, background: subTab === "blog" ? C.blueM : "transparent", color: subTab === "blog" ? "#fff" : C.textSub, transition: "all .2s" }}>
          <FaNewspaper style={{ marginRight: 8 }} /> Articles
        </button>
        <button onClick={() => setSubTab("media")} style={{ padding: "10px 24px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, fontWeight: subTab === "media" ? 700 : 500, background: subTab === "media" ? C.red : "transparent", color: subTab === "media" ? "#fff" : C.textSub, transition: "all .2s" }}>
          <FaVideo style={{ marginRight: 8 }} /> Media
        </button>
        <button onClick={() => setSubTab("pages")} style={{ padding: "10px 24px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, fontWeight: subTab === "pages" ? 700 : 500, background: subTab === "pages" ? C.teal : "transparent", color: subTab === "pages" ? "#fff" : C.textSub, transition: "all .2s" }}>
          <FaEnvelope style={{ marginRight: 8 }} /> Page d'accueil
        </button>
      </div>
      {subTab === "blog" && (
        <DataTable
          title={`Articles — ${articles.length} articles`}
          columns={[{ key: "titre", label: "Titre", sortable: true }, { key: "type", label: "Type", sortable: true }, { key: "categorie", label: "Categorie", sortable: true }, { key: "image", label: "Image" }, { key: "pdf", label: "PDF" }, { key: "statut", label: "Statut", sortable: true }, { key: "actions", label: "Actions" }]}
          data={articles} searchKeys={["titre", "description", "categorie"]}
          filters={[{ key: "statut", label: "Filtrer", options: [{ value: "publie", label: "Publie" }, { value: "brouillon", label: "Brouillon" }, { value: "archive", label: "Archive" }] }, { key: "type", label: "Type", options: [{ value: "article", label: "Article" }, { value: "conseil", label: "Conseil" }] }]}
          actions={<button className="btn btn-teal" style={{ fontSize: 12 }} onClick={onAddArticle}>Nouvel article</button>}
          renderRow={(a: any) => (
            <tr key={a.id}>
              <td><div style={{ fontWeight: 600, fontSize: 13, color: C.text }}>{a.titre}</div><div style={{ fontSize: 11, color: C.textSub, marginTop: 2 }}>{(a.description || "").slice(0, 60)}{(a.description || "").length > 60 ? "..." : ""}</div></td>
              <td><span style={{ background: C.blueL, color: C.blue, borderRadius: 6, padding: "2px 9px", fontSize: 12, fontWeight: 600 }}>{a.type}</span></td>
              <td style={{ color: C.textSub }}>{a.categorie || "—"}</td>
              <td>{a.image ? <a href={`${BASE}/uploads/articles-img/${a.image}`} target="_blank" style={{ display: "inline-flex", alignItems: "center", gap: 4, background: C.tealL, color: C.tealD, textDecoration: "none", padding: "4px 8px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}><FaImage />Image</a> : <span style={{ color: C.textSub, fontSize: 11 }}>—</span>}</td>
              <td>{a.pdf ? <a href={`${BASE}/uploads/articles-pdf/${a.pdf}`} target="_blank" style={{ display: "inline-flex", alignItems: "center", gap: 4, background: C.cyanL, color: C.cyan, textDecoration: "none", padding: "4px 8px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}><FaFilePdf />PDF</a> : <span style={{ color: C.textSub, fontSize: 11 }}>—</span>}</td>
              <td><StatusBadge statut={a.statut} /></td>
              <td><div style={{ display: "flex", gap: 5 }}>{a.statut === "brouillon" && <button className="btn btn-green" style={{ fontSize: 12 }} onClick={() => onPublierArticle(a.id)}>Publier</button>}<button className="btn btn-teal" style={{ fontSize: 11, padding: "5px 9px" }} onClick={() => onEditArticle(a)}>Modifier</button><button className="btn btn-red" style={{ fontSize: 11, padding: "5px 9px" }} onClick={() => onSupprimerArticle(a.id)}>Supprimer</button></div></td>
            </tr>
          )}
          emptyText="Aucun article"
        />
      )}
      {subTab === "media" && (
        <DataTable
          title={`Medias — ${medias.length} elements`}
          columns={[{ key: "titre", label: "Titre", sortable: true }, { key: "emission", label: "Emission" }, { key: "date_publication", label: "Date" }, { key: "statut", label: "Statut" }, { key: "actions", label: "" }]}
          data={medias} searchKeys={["titre", "description", "emission"]}
          filters={[{ key: "statut", label: "Filtrer", options: [{ value: "publie", label: "Publie" }, { value: "brouillon", label: "Brouillon" }] }]}
          actions={<button className="btn btn-teal" style={{ fontSize: 12 }} onClick={onAddMedia}>Ajouter un media</button>}
          renderRow={(m: any) => (
            <tr key={m.id}>
              <td><div style={{ fontWeight: 600, fontSize: 13 }}>{m.titre}</div><div style={{ fontSize: 11, color: C.textSub, marginTop: 2 }}>{m.description?.slice(0, 60)}</div></td>
              <td style={{ color: C.textSub }}>{m.emission || "—"}</td>
              <td style={{ fontSize: 12, color: C.textSub }}>{new Date(m.date_publication).toLocaleDateString("fr-FR")}</td>
              <td><StatusBadge statut={m.statut} /></td>
              <td><div style={{ display: "flex", gap: 5 }}><button className="btn btn-blue" style={{ fontSize: 11, padding: "5px 9px" }} onClick={() => onEditMedia(m)}>Modifier</button><button className="btn btn-red" style={{ fontSize: 11, padding: "5px 9px" }} onClick={() => onSupprimerMedia(m.id)}>Supprimer</button></div></td>
            </tr>
          )}
          emptyText="Aucun media"
        />
      )}
      {subTab === "pages" && <ContenuPlateformeView token={token} />}
    </div>
  );
}

function ContenuPlateformeView({ token }: { token: string }) {
  const [activeSection, setActiveSection] = useState<"histoire" | "contact">("histoire");
  const [hForm, setHForm] = useState<any>({});
  const [savingH, setSavingH] = useState(false);
  const [contactConfig, setContactConfig] = useState<any>(null);
  const [savingContact, setSavingContact] = useState(false);
  const [toast, setToast] = useState({ text: "", ok: true });

  const notify = (text: string, ok = true) => {
    setToast({ text, ok });
    setTimeout(() => setToast({ text: "", ok: true }), 3000);
  };

  const hf = (k: string) => hForm[k] || "";
  const setHF = (k: string, v: string) => setHForm((p: any) => ({ ...p, [k]: v }));

  const loadHistoire = async () => {
    try {
      const res = await fetch(`${BASE}/histoire`);
      if (res.ok) setHForm(await res.json());
    } catch (error) {
      console.error("Erreur chargement histoire:", error);
    }
  };
  const loadContactConfig = async () => {
    try {
      const res = await fetch(`${BASE}/contact/config`);
      if (res.ok) setContactConfig(await res.json());
    } catch (error) {
      console.error("Erreur chargement contact config:", error);
    }
  };

  useEffect(() => {
    loadHistoire();
    loadContactConfig();
  }, []);

  const saveHistoire = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingH(true);
    try {
      const res = await fetch(`${BASE}/histoire`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(hForm),
      });
      if (res.ok) {
        notify("Page À propos mise à jour !");
        loadHistoire();
      } else {
        notify("Erreur lors de la sauvegarde", false);
      }
    } catch {
      notify("Erreur réseau", false);
    }
    setSavingH(false);
  };

  const saveContactConfig = async () => {
    setSavingContact(true);
    try {
      const res = await fetch(`${BASE}/contact/config`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(contactConfig),
      });
      if (res.ok) {
        notify("Page Contact mise à jour !");
        loadContactConfig();
      } else {
        notify("Erreur lors de la sauvegarde", false);
      }
    } catch {
      notify("Erreur réseau", false);
    }
    setSavingContact(false);
  };

  return (
    <div>
      {/* Toast */}
      {toast.text && (
        <div style={{ position: "fixed", top: 18, right: 18, zIndex: 9999, background: C.white, border: `1px solid ${toast.ok ? C.greenM + "50" : C.red + "50"}`, borderLeft: `4px solid ${toast.ok ? C.greenM : C.red}`, color: toast.ok ? C.green : C.red, borderRadius: 12, padding: "13px 18px", fontWeight: 700, fontSize: 13, boxShadow: "0 10px 36px rgba(0,0,0,.09)", maxWidth: 360 }}>
          {toast.text}
        </div>
      )}

      {/* En-tête */}
      <div style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "2px", marginBottom: 4 }}>Gestion du contenu</div>
          <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Contenu de la Plateforme</h1>
          <p style={{ fontSize: 12.5, color: C.textSub, marginTop: 4 }}>Gérez les pages À propos et Contact</p>
        </div>
        <a href="/a-propos" target="_blank" className="btn btn-gray" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>Voir la page À propos →</a>
      </div>

      {/* Onglets */}
      <div style={{ display: "flex", gap: 4, background: "#fff", borderRadius: 14, border: `1px solid ${C.border}`, padding: "6px", marginBottom: 28, width: "fit-content" }}>
        <button onClick={() => setActiveSection("histoire")} style={{ padding: "10px 24px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, fontWeight: activeSection === "histoire" ? 700 : 500, background: activeSection === "histoire" ? C.teal : "transparent", color: activeSection === "histoire" ? "#fff" : C.textSub, transition: "all .2s" }}>
          <FaNewspaper style={{ marginRight: 8 }} /> Page À propos
        </button>
        <button onClick={() => setActiveSection("contact")} style={{ padding: "10px 24px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, fontWeight: activeSection === "contact" ? 700 : 500, background: activeSection === "contact" ? C.blueM : "transparent", color: activeSection === "contact" ? "#fff" : C.textSub, transition: "all .2s" }}>
          <FaEnvelope style={{ marginRight: 8 }} /> Page Contact
        </button>
      </div>

      {/* SECTION HISTOIRE (À propos) */}
      {activeSection === "histoire" && (
        <form onSubmit={saveHistoire}>
          {/* ===== HERO ===== */}
          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", marginBottom: 20 }}>
            <div style={{ padding: "13px 20px", borderBottom: `1px solid ${C.border}`, background: "#FAFCFE", display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#F7B500" }} />
              <span style={{ fontWeight: 600, fontSize: 13.5, color: C.text }}>Section Hero</span>
            </div>
            <div style={{ padding: "18px 20px", display: "grid", gridTemplateColumns: "180px 1fr", gap: 14, alignItems: "start" }}>
              <HField label="Année de création" cle="annee_creation" hf={hf} setHF={setHF} placeholder="2019" />
              <HField label="Description principale" cle="description_hero" rows={3} hf={hf} setHF={setHF} placeholder="Depuis 2019, nous connectons les startups…" />
            </div>
          </div>

          {/* ===== VISION ===== */}
          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", marginBottom: 20 }}>
            <div style={{ padding: "13px 20px", borderBottom: `1px solid ${C.border}`, background: "#FAFCFE", display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#3B82F6" }} />
              <span style={{ fontWeight: 600, fontSize: 13.5, color: C.text }}>Section Vision</span>
            </div>
            <div style={{ padding: "18px 20px" }}>
              <HField label="Description vision" cle="description_vision" rows={3} hf={hf} setHF={setHF} placeholder="Notre vision est de créer un écosystème…" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                <HField label="Point fort 1" cle="vision_point1" hf={hf} setHF={setHF} placeholder="Accès universel à l'expertise…" />
                <HField label="Point fort 2" cle="vision_point2" hf={hf} setHF={setHF} placeholder="Réseau pan-africain…" />
                <HField label="Point fort 3" cle="vision_point3" hf={hf} setHF={setHF} placeholder="Technologie au service…" />
                <HField label="Point fort 4" cle="vision_point4" hf={hf} setHF={setHF} placeholder="1 000 startups accompagnées…" />
              </div>
              <HField label="Citation" cle="citation" rows={2} hf={hf} setHF={setHF} placeholder="Nous ne faisons pas que connecter…" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <HField label="Auteur de la citation" cle="citation_auteur" hf={hf} setHF={setHF} placeholder="Ahmed Benslimane" />
                <HField label="Rôle de l'auteur" cle="citation_role" hf={hf} setHF={setHF} placeholder="CEO & Co-fondateur" />
              </div>
            </div>
          </div>

          {/* ===== MISSION (3 cartes) ===== */}
          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", marginBottom: 20 }}>
            <div style={{ padding: "13px 20px", borderBottom: `1px solid ${C.border}`, background: "#FAFCFE", display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10B981" }} />
              <span style={{ fontWeight: 600, fontSize: 13.5, color: C.text }}>Mission</span>
            </div>
            <div style={{ padding: "18px 20px" }}>
              <HField label="Description de la mission" cle="mission_desc" rows={3} hf={hf} setHF={setHF} placeholder="Offrir aux startups un accès privilégié…" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginTop: 12 }}>
                {[1, 2, 3].map((idx) => (
                  <div key={idx} style={{ border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px", background: "#FAFCFE" }}>
                    <HField label={`Titre carte ${idx}`} cle={`mission_card${idx}_title`} hf={hf} setHF={setHF} placeholder={`Carte ${idx}`} />
                    <HField label={`Description carte ${idx}`} cle={`mission_card${idx}_desc`} rows={2} hf={hf} setHF={setHF} placeholder={`Description carte ${idx}`} />
                    <HField label={`Item 1`} cle={`mission_card${idx}_item1`} hf={hf} setHF={setHF} placeholder="Item 1" />
                    <HField label={`Item 2`} cle={`mission_card${idx}_item2`} hf={hf} setHF={setHF} placeholder="Item 2" />
                    <HField label={`Item 3`} cle={`mission_card${idx}_item3`} hf={hf} setHF={setHF} placeholder="Item 3" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ===== TIMELINE (6 étapes) ===== */}
          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", marginBottom: 20 }}>
            <div style={{ padding: "13px 20px", borderBottom: `1px solid ${C.border}`, background: "#FAFCFE", display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#F59E0B" }} />
              <span style={{ fontWeight: 600, fontSize: 13.5, color: C.text }}>Timeline (Historique)</span>
            </div>
            <div style={{ padding: "18px 20px" }}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: 12, marginBottom: 16, paddingBottom: 12, borderBottom: n !== 6 ? `1px solid ${C.border}` : "none" }}>
                  <HField label={`Année ${n}`} cle={`timeline${n}_year`} hf={hf} setHF={setHF} placeholder={`202${n-1}`} />
                  <div>
                    <HField label={`Titre étape ${n}`} cle={`timeline${n}_title`} hf={hf} setHF={setHF} placeholder={`Titre ${n}`} />
                    <HField label={`Description étape ${n}`} cle={`timeline${n}_desc`} rows={1} hf={hf} setHF={setHF} placeholder={`Description ${n}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ===== VALEURS (3 valeurs) ===== */}
          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", marginBottom: 20 }}>
            <div style={{ padding: "13px 20px", borderBottom: `1px solid ${C.border}`, background: "#FAFCFE", display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#8B5CF6" }} />
              <span style={{ fontWeight: 600, fontSize: 13.5, color: C.text }}>Valeurs</span>
            </div>
            <div style={{ padding: "18px 20px" }}>
              {[1, 2, 3].map((n) => (
                <div key={n} style={{ marginBottom: 20, padding: 12, border: `1px solid ${C.border}`, borderRadius: 12, background: "#FAFCFE" }}>
                  <HField label={`Titre valeur ${n}`} cle={`valeur${n}_titre`} hf={hf} setHF={setHF} placeholder={`Excellence ${n}`} />
                  <HField label={`Description valeur ${n}`} cle={`valeur${n}_desc`} rows={2} hf={hf} setHF={setHF} placeholder={`Description valeur ${n}`} />
                  <HField label={`Couleur (hex) valeur ${n}`} cle={`valeur${n}_color`} hf={hf} setHF={setHF} placeholder="#F7B500" />
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 11, padding: "6px 0 4px" }}>
            <button type="button" className="btn btn-gray" onClick={loadHistoire}>Annuler les changements</button>
            <button type="submit" className="btn btn-teal" disabled={savingH} style={{ padding: "10px 28px", fontSize: 14 }}>
              {savingH ? "Sauvegarde en cours..." : "Sauvegarder toutes les modifications"}
            </button>
          </div>
        </form>
      )}

      {/* SECTION CONTACT */}
      {activeSection === "contact" && (
        <ContactConfigForm contactConfig={contactConfig} setContactConfig={setContactConfig} onSave={saveContactConfig} saving={savingContact} />
      )}
    </div>
  );
}
function ContactConfigForm({ contactConfig, setContactConfig, onSave, saving }: any) {
  const [form, setForm] = useState({
    email: contactConfig?.email || "contact@beh.com",
    telephone: contactConfig?.telephone || "+216 29 524 360",
    adresse: contactConfig?.adresse || "Tunis, Tunisie",
    horaires: contactConfig?.horaires || "Lun - Ven : 9h00 - 18h00",
    description_hero: contactConfig?.description_hero || "Une question ? Un projet ? Notre equipe est a votre ecoute pour vous accompagner.",
    latitude: contactConfig?.latitude || "36.8065",
    longitude: contactConfig?.longitude || "10.1815",
  });

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setContactConfig(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", marginBottom: 24, boxShadow: "0 2px 8px rgba(0,0,0,.04)" }}>
      <div style={{ padding: "13px 20px", borderBottom: `1px solid ${C.border}`, background: "#FAFCFE", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#F7B500" }} />
        <span style={{ fontWeight: 600, fontSize: 13.5, color: C.text }}>Page Contact — Informations modifiables</span>
      </div>
      <div style={{ padding: "20px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div><label className="lbl">Email de contact</label><div className="field-icon-wrap" style={{ position: "relative" }}><FaEnvelopeIcon style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94A3B8", fontSize: 14 }} /><input type="email" className="inp" value={form.email} onChange={e => handleChange("email", e.target.value)} style={{ paddingLeft: 38 }} /></div></div>
          <div><label className="lbl">Telephone</label><div className="field-icon-wrap" style={{ position: "relative" }}><FaPhone style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94A3B8", fontSize: 14 }} /><input type="text" className="inp" value={form.telephone} onChange={e => handleChange("telephone", e.target.value)} style={{ paddingLeft: 38 }} /></div></div>
          <div><label className="lbl">Adresse</label><div className="field-icon-wrap" style={{ position: "relative" }}><FaMapIcon style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94A3B8", fontSize: 14 }} /><input type="text" className="inp" value={form.adresse} onChange={e => handleChange("adresse", e.target.value)} style={{ paddingLeft: 38 }} /></div></div>
          <div><label className="lbl">Horaires</label><div className="field-icon-wrap" style={{ position: "relative" }}><FaClock style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94A3B8", fontSize: 14 }} /><input type="text" className="inp" value={form.horaires} onChange={e => handleChange("horaires", e.target.value)} style={{ paddingLeft: 38 }} /></div></div>
          <div style={{ gridColumn: "span 2" }}><label className="lbl">Description Hero</label><textarea className="inp" rows={2} value={form.description_hero} onChange={e => handleChange("description_hero", e.target.value)} /></div>
          <div><label className="lbl">Latitude (carte Google Maps)</label><input type="text" className="inp" value={form.latitude} onChange={e => handleChange("latitude", e.target.value)} placeholder="36.8065" /></div>
          <div><label className="lbl">Longitude (carte Google Maps)</label><input type="text" className="inp" value={form.longitude} onChange={e => handleChange("longitude", e.target.value)} placeholder="10.1815" /></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
          <button className="btn btn-gray" onClick={() => window.location.reload()}>Annuler</button>
          <button className="btn btn-teal" onClick={onSave} disabled={saving}>{saving ? "Sauvegarde..." : "Sauvegarder"}</button>
        </div>
      </div>
    </div>
  );
}

function ServicesView({
  formations,
  podcasts,
  onPublierFormation,
  onArchiverFormation,
  onSupprimerFormation,
  onEditFormation,
  onAddFormation,
  onPublierPodcast,
  onArchiverPodcast,
  onSupprimerPodcast,
  onEditPodcast,
  onAddPodcast
}: any) {
  const [subTab, setSubTab] = useState<"catalogue" | "surmesure" | "podcasts">("catalogue");

  // Séparation des formations
  const formationsCatalogue = formations.filter((f: any) => !f.expert_id);
  const formationsSurMesure = formations.filter((f: any) => f.expert_id);

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: C.teal, textTransform: "uppercase", letterSpacing: "2px", marginBottom: 4 }}>Gestion des offres</div>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Services</h1>
        <p style={{ fontSize: 12.5, color: C.textSub, marginTop: 4 }}>Catalogue de formations, offres sur mesure et podcasts</p>
      </div>

      <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,.04)" }}>
        {/* Nouveaux onglets */}
        <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, gap: 2 }}>
          <button
            onClick={() => setSubTab("catalogue")}
            style={{
              flex: 1,
              padding: "14px 22px",
              border: "none",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 14,
              fontWeight: subTab === "catalogue" ? 700 : 500,
              color: subTab === "catalogue" ? C.text : C.textSub,
              background: subTab === "catalogue" ? C.white : "#FAFCFE",
              borderBottom: subTab === "catalogue" ? `2px solid ${C.purple}` : "2px solid transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10
            }}
          >
            Formations disponibles
            <span style={{ background: C.purple + "20", color: C.purple, borderRadius: 99, padding: "2px 9px", fontSize: 11, fontWeight: 700 }}>{formationsCatalogue.length}</span>
          </button>
          <button
            onClick={() => setSubTab("surmesure")}
            style={{
              flex: 1,
              padding: "14px 22px",
              border: "none",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 14,
              fontWeight: subTab === "surmesure" ? 700 : 500,
              color: subTab === "surmesure" ? C.text : C.textSub,
              background: subTab === "surmesure" ? C.white : "#FAFCFE",
              borderBottom: subTab === "surmesure" ? `2px solid ${C.amber}` : "2px solid transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10
            }}
          >
             Formations sur mesure
            <span style={{ background: C.amber + "20", color: "#B45309", borderRadius: 99, padding: "2px 9px", fontSize: 11, fontWeight: 700 }}>{formationsSurMesure.length}</span>
          </button>
          <button
            onClick={() => setSubTab("podcasts")}
            style={{
              flex: 1,
              padding: "14px 22px",
              border: "none",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 14,
              fontWeight: subTab === "podcasts" ? 700 : 500,
              color: subTab === "podcasts" ? C.text : C.textSub,
              background: subTab === "podcasts" ? C.white : "#FAFCFE",
              borderBottom: subTab === "podcasts" ? `2px solid ${C.cyan}` : "2px solid transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10
            }}
          >
             Podcasts 
            <span style={{ background: C.cyan + "20", color: C.cyan, borderRadius: 99, padding: "2px 9px", fontSize: 11, fontWeight: 700 }}>{podcasts.length}</span>
          </button>
        </div>

        <div style={{ padding: "20px" }}>
          {/* FORMATIONS DISPONIBLES (catalogue) */}
          {subTab === "catalogue" && (
            <DataTable
              title={`Formations catalogue — ${formationsCatalogue.length} au total`}
              columns={[
                { key: "titre", label: "Formation", sortable: true },
                { key: "domaine", label: "Domaine", sortable: true },
                { key: "formateurs", label: "Formateur(s)" },
                { key: "mode", label: "Mode", sortable: true },
                { key: "prix", label: "Prix" },
                { key: "statut", label: "Statut", sortable: true },
                { key: "actions", label: "Actions" }
              ]}
              data={formationsCatalogue}
              searchKeys={["titre", "domaine", "description", "formateur"]}
              filters={[
                { key: "statut", label: "Statut", options: [{ value: "publie", label: "Publié" }, { value: "brouillon", label: "Brouillon" }, { value: "archive", label: "Archivé" }] },
                { key: "mode", label: "Mode", options: [{ value: "en_ligne", label: "En ligne" }, { value: "presentiel", label: "Présentiel" }, { value: "hybride", label: "Hybride" }] }
              ]}
              actions={<button className="btn btn-purple" style={{ fontSize: 12 }} onClick={onAddFormation}>+ Nouvelle formation</button>}
              renderRow={(f: any) => {
                let formateursText = "—";
                if (f.formateur_details && Array.isArray(f.formateur_details) && f.formateur_details.length > 0) {
                  formateursText = f.formateur_details.map((fd: any) => `${fd.prenom} ${fd.nom}`.trim()).join(", ");
                } else if (f.formateur && f.formateur.trim()) {
                  formateursText = f.formateur;
                }
                return (
                  <tr key={f.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                        {f.image ? <img src={`${BASE}/uploads/formations/${f.image}`} style={{ width: 36, height: 36, borderRadius: 8, objectFit: "cover" }} alt="" /> : <div style={{ width: 36, height: 36, borderRadius: 8, background: `linear-gradient(135deg, ${C.purple}, #5B21B6)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#fff", fontWeight: 700 }}>F</div>}
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{f.titre}</div>
                      </div>
                    </td>
                    <td><span style={{ background: `${C.purple}12`, color: C.purple, borderRadius: 6, padding: "2px 9px", fontSize: 12, fontWeight: 600 }}>{f.domaine || "—"}</span></td>
                    <td><span style={{ color: C.textSub, fontSize: 12 }}>{formateursText}</span></td>
                    <td><span style={{ color: C.textSub, fontSize: 12 }}>{f.mode === "en_ligne" ? "En ligne" : f.mode === "presentiel" ? "Présentiel" : f.mode || "—"}</span></td>
                    <td><span style={{ fontWeight: 600 }}>{f.gratuit ? <span style={{ color: C.greenM }}>Gratuit</span> : f.prix ? `${f.prix} DT` : "—"}</span></td>
                    <td><StatusBadge statut={f.statut} /></td>
                    <td>
                      <div style={{ display: "flex", gap: 4 }}>
                        {f.statut !== "publie" && <button className="btn btn-green" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onPublierFormation(f.id)}>Publier</button>}
                        {f.statut === "publie" && <button className="btn btn-gray" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onArchiverFormation(f.id)}>Archiver</button>}
                        <button className="btn btn-blue" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onEditFormation(f)}>Modifier</button>
                        <button className="btn btn-red" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onSupprimerFormation(f.id)}>Supprimer</button>
                      </div>
                    </td>
                  </tr>
                );
              }}
              emptyText="Aucune formation catalogue"
            />
          )}

          {/* FORMATIONS SUR MESURE */}
          {subTab === "surmesure" && (
            <DataTable
              title={`Formations sur mesure — ${formationsSurMesure.length} au total`}
              columns={[
                { key: "titre", label: "Formation", sortable: true },
                { key: "domaine", label: "Domaine", sortable: true },
                { key: "expert", label: "Expert", sortable: true },
                { key: "mode", label: "Mode" },
                { key: "prix", label: "Prix" },
                { key: "statut", label: "Statut" },
                { key: "actions", label: "Actions" }
              ]}
              data={formationsSurMesure}
              searchKeys={["titre", "domaine", "expert.user.prenom", "expert.user.nom"]}
              filters={[
                { key: "statut", label: "Statut", options: [{ value: "publie", label: "Publiée" }, { value: "brouillon", label: "Brouillon" }, { value: "refuse", label: "Refusée" }] }
              ]}
              renderRow={(f: any) => {
                const expertName = f.expert?.user?.prenom && f.expert?.user?.nom
                  ? `${f.expert.user.prenom} ${f.expert.user.nom}`
                  : f.expert?.user?.email || "Expert inconnu";
                return (
                  <tr key={f.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                        {f.image ? <img src={`${BASE}/uploads/formations/${f.image}`} style={{ width: 36, height: 36, borderRadius: 8, objectFit: "cover" }} alt="" /> : <div style={{ width: 36, height: 36, borderRadius: 8, background: `linear-gradient(135deg, ${C.amber}, #D97706)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#fff", fontWeight: 700 }}>M</div>}
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{f.titre}</div>
                      </div>
                    </td>
                    <td><span style={{ background: `${C.amber}12`, color: "#B45309", borderRadius: 6, padding: "2px 9px", fontSize: 12, fontWeight: 600 }}>{f.domaine || "—"}</span></td>
                    <td><span style={{ color: C.textSub, fontSize: 12 }}>{expertName}</span></td>
                    <td><span style={{ color: C.textSub, fontSize: 12 }}>{f.mode === "en_ligne" ? "En ligne" : f.mode === "presentiel" ? "Présentiel" : f.mode || "—"}</span></td>
                    <td><span style={{ fontWeight: 600 }}>{f.gratuit ? <span style={{ color: C.greenM }}>Gratuit</span> : f.prix ? `${f.prix} DT` : "—"}</span></td>
                    <td><StatusBadge statut={f.statut} /></td>
                    <td>
                      <div style={{ display: "flex", gap: 4 }}>
                        {f.statut === "brouillon" && <button className="btn btn-green" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onPublierFormation(f.id)}>Publier</button>}
                        {f.statut === "publie" && <button className="btn btn-gray" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onArchiverFormation(f.id)}>Archiver</button>}
                        <button className="btn btn-red" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onSupprimerFormation(f.id)}>Supprimer</button>
                      </div>
                    </td>
                  </tr>
                );
              }}
              emptyText="Aucune formation sur mesure pour le moment"
            />
          )}

          {/* PODCASTS (inchangé mais mieux isolé) */}
          {subTab === "podcasts" && (
            <DataTable
              title={`Podcasts et vidéos — ${podcasts.length} au total`}
              columns={[
                { key: "titre", label: "Titre", sortable: true },
                { key: "auteur", label: "Auteur", sortable: true },
                { key: "domaine", label: "Domaine", sortable: true },
                { key: "type_media", label: "Format" },
                { key: "statut", label: "Statut" },
                { key: "actions", label: "Actions" }
              ]}
              data={podcasts}
              searchKeys={["titre", "auteur", "domaine", "description"]}
              filters={[{ key: "statut", label: "Statut", options: [{ value: "publie", label: "Publié" }, { value: "brouillon", label: "Brouillon" }, { value: "archive", label: "Archivé" }] }]}
              actions={<button className="btn btn-cyan" style={{ fontSize: 12 }} onClick={onAddPodcast}>+ Ajouter un podcast</button>}
              renderRow={(p: any) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 8, overflow: "hidden", background: `linear-gradient(135deg, ${C.cyan}, ${C.cyan}99)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        {p.image ? <img src={`${BASE}/uploads/podcasts-images/${p.image}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" /> : <span style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>V</span>}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{p.titre}</div>
                    </div>
                  </td>
                  <td style={{ color: C.textSub }}>{p.auteur || "—"}</td>
                  <td><span style={{ background: `${C.cyan}12`, color: C.cyan, borderRadius: 6, padding: "2px 9px", fontSize: 12, fontWeight: 600 }}>{p.domaine || "—"}</span></td>
                  <td>{p.url_audio && p.url_audio.startsWith("http") ? <span style={{ background: `${C.blueM}12`, color: C.blueM, borderRadius: 6, padding: "2px 9px", fontSize: 11.5, fontWeight: 600 }}>Lien externe</span> : <span style={{ background: `${C.purple}12`, color: C.purple, borderRadius: 6, padding: "2px 9px", fontSize: 11.5, fontWeight: 600 }}>Fichier MP4</span>}</td>
                  <td><StatusBadge statut={p.statut} /></td>
                  <td>
                    <div style={{ display: "flex", gap: 4 }}>
                      {p.statut === "brouillon" && <button className="btn btn-green" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onPublierPodcast(p.id)}>Publier</button>}
                      {p.statut === "publie" && <button className="btn btn-gray" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onArchiverPodcast(p.id)}>Archiver</button>}
                      {!p.expert_id && <button className="btn btn-blue" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onEditPodcast(p)}>Modifier</button>}
                      <button className="btn btn-red" style={{ fontSize: 11, padding: "4px 9px" }} onClick={() => onSupprimerPodcast(p.id)}>Supprimer</button>
                    </div>
                  </td>
                </tr>
              )}
              emptyText="Aucun podcast/vidéo"
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ===================== COMPOSANT PRINCIPAL DASHBOARD ADMIN =====================
export default function DashboardAdmin() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [sideCollapsed, setSideCollapsed] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [realUser, setRealUser] = useState<any>(null);
  const [isOnline, setIsOnline] = useState(true);

  const [experts, setExperts] = useState<any[]>([]);
  const [startups, setStartups] = useState<any[]>([]);
  const [temoignages, setTemoignages] = useState<any[]>([]);
  const [articles, setArticles] = useState<any[]>([]);
  const [contactMsgs, setContactMsgs] = useState<any[]>([]);
  const [formations, setFormations] = useState<any[]>([]);
  const [podcasts, setPodcasts] = useState<any[]>([]);
  const [demandes, setDemandes] = useState<any[]>([]);
  const [medias, setMedias] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ text: "", ok: true });

  const [showMediaModal, setShowMediaModal] = useState(false);
  const [editingMedia, setEditingMedia] = useState<any>(null);
  const [selectedExpert, setSelectedExpert] = useState<any>(null);
  const [selectedStartup, setSelectedStartup] = useState<any>(null);
  const [selectedDemande, setSelectedDemande] = useState<any>(null);
  const [selectedExpertProfile, setSelectedExpertProfile] = useState<any>(null);
  const [selectedFormationValidation, setSelectedFormationValidation] = useState<any>(null);
  const [selectedPodcastValidation, setSelectedPodcastValidation] = useState<any>(null);
  const [showFormationForm, setShowFormationForm] = useState(false);
  const [editingFormation, setEditingFormation] = useState<any>(null);
  const [showPodcastForm, setShowPodcastForm] = useState(false);
  const [editingPodcast, setEditingPodcast] = useState<any>(null);
  const [showArticleModal, setShowArticleModal] = useState(false);
  const [editingArticle, setEditingArticle] = useState<any>(null);
  const [replyModal, setReplyModal] = useState<any>({ open: false, messageId: 0, email: "", nom: "", prenom: "" });
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [devisCache, setDevisCache] = useState<Record<number, any[]>>({});

  const tokenVal = () => (typeof window !== "undefined" ? localStorage.getItem("access_token") || "" : "");
  const hdr = () => ({ Authorization: `Bearer ${tokenVal()}` });
  const hdrJ = () => ({ Authorization: `Bearer ${tokenVal()}`, "Content-Type": "application/json" });
  function notify(text: string, ok = true) { setToast({ text, ok }); setTimeout(() => setToast({ text: "", ok: true }), 3200); }

  useEffect(() => {
    const h1 = () => setIsOnline(true), h2 = () => setIsOnline(false);
    window.addEventListener("online", h1); window.addEventListener("offline", h2);
    setIsOnline(navigator.onLine);
    return () => { window.removeEventListener("online", h1); window.removeEventListener("offline", h2); };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = tokenVal();
    if (!t) { router.replace("/connexion"); return; }
    fetch(`${BASE}/auth/me`, { headers: { Authorization: `Bearer ${t}` } })
      .then(async res => {
        const user = await res.json();
        if (user.role !== "admin") {
          localStorage.removeItem("access_token");
          router.replace("/connexion");
          return;
        }
        setRealUser(user);
        loadAll(); loadArticles(); loadContactMessages(); loadFormations(); loadPodcasts(); loadDemandes(); loadMedias();
      })
      .catch(() => { localStorage.removeItem("access_token"); router.replace("/connexion"); })
      .finally(() => setLoadingAuth(false));
  }, []);

  async function loadAll() { setLoading(true); try { const [e, s, t] = await Promise.all([fetch(`${BASE}/admin/experts?_=${Date.now()}`, { headers: hdr() }).then(r => r.json()), fetch(`${BASE}/admin/startups?_=${Date.now()}`, { headers: hdr() }).then(r => r.json()), fetch(`${BASE}/temoignages/all?_=${Date.now()}`, { headers: hdr() }).then(r => r.json())]); setExperts(Array.isArray(e) ? e : []); setStartups(Array.isArray(s) ? s : []); setTemoignages(Array.isArray(t) ? t : []); } catch { notify("Erreur chargement", false); } setLoading(false); }
  async function loadFormations() { const token = localStorage.getItem("access_token"); const res = await fetch("http://localhost:3001/formations/admin/all", { headers: { Authorization: `Bearer ${token}` } }); const data = await res.json(); setFormations(data); }
  async function loadPodcasts() { try { const r = await fetch(`${BASE}/admin/podcasts/all?_=${Date.now()}`, { headers: hdr() }); let all = r.ok ? await r.json() : []; all = all.filter((p: any) => p.type_media === "video" || !p.type_media); setPodcasts(all); } catch { setPodcasts([]); } }
  async function loadDemandes() { try { const r = await fetch(`${BASE}/demandes-service/all?_=${Date.now()}`, { headers: hdr() }); setDemandes(r.ok ? await r.json() : []); } catch { setDemandes([]); } }
  async function loadArticles() { try { const r = await fetch(`${BASE}/articles/admin/all?_=${Date.now()}`, { headers: hdr() }); if (r.ok) setArticles(await r.json()); } catch { } }
  async function loadContactMessages() { try { const r = await fetch(`${BASE}/contact/messages?_=${Date.now()}`, { headers: hdr() }); if (r.ok) setContactMsgs(await r.json()); } catch { } }
  async function loadMedias() { try { const r = await fetch(`${BASE}/admin/medias/all`, { headers: hdr() }); setMedias(r.ok ? await r.json() : []); } catch { setMedias([]); } }
  async function loadDevisForDemande(demandeId: number) { if (devisCache[demandeId]) return devisCache[demandeId]; try { const r = await fetch(`${BASE}/devis/admin/by-demande/${demandeId}`, { headers: hdr() }); const data = r.ok ? await r.json() : []; setDevisCache(prev => ({ ...prev, [demandeId]: data })); return data; } catch { return []; } }

  async function supprimerMedia(id: number) { if (!confirm("Supprimer ?")) return; const r = await fetch(`${BASE}/admin/medias/${id}`, { method: "DELETE", headers: hdr() }); if (r.ok) { notify("Supprime"); loadMedias(); } else notify("Erreur", false); }
  async function valider(type: string, id: number) { if (!confirm("Valider ?")) return; const r = await fetch(`${BASE}/admin/${type}/${id}/valider`, { method: "PATCH", headers: hdr() }); if (r.ok) { notify("Valide !"); setSelectedExpert(null); setSelectedStartup(null); loadAll(); } else { notify("Erreur", false); } }
  async function refuser(type: string, id: number) { if (!confirm("Refuser ?")) return; const r = await fetch(`${BASE}/admin/${type}/${id}/refuser`, { method: "PATCH", headers: hdr() }); if (r.ok) { notify("Refuse"); setSelectedExpert(null); setSelectedStartup(null); loadAll(); } else { notify("Erreur", false); } }
  async function validerModification(id: number) { const r = await fetch(`${BASE}/experts/${id}/valider-modification`, { method: "PATCH", headers: hdr() }); if (r.ok) notify("Modification validee"); else notify("Erreur", false); loadAll(); }
  async function refuserModification(id: number) { const r = await fetch(`${BASE}/experts/${id}/refuser-modification`, { method: "PATCH", headers: hdr() }); if (r.ok) notify("Modification refusee"); else notify("Erreur", false); loadAll(); }
  async function validerTemo(id: number) { const r = await fetch(`${BASE}/temoignages/${id}/valider`, { method: "PATCH", headers: hdr() }); if (r.ok) { notify("Publie !"); loadAll(); } else notify("Erreur", false); }
  async function refuserTemo(id: number) { const r = await fetch(`${BASE}/temoignages/${id}/refuser`, { method: "PATCH", headers: hdr() }); if (r.ok) { notify("Refuse"); loadAll(); } else notify("Erreur", false); }
  async function supprimerTemo(id: number) { if (!confirm("Supprimer ?")) return; const r = await fetch(`${BASE}/temoignages/${id}`, { method: "DELETE", headers: hdr() }); if (r.ok) notify("Supprime"); loadAll(); }
  async function marquerLu(id: number) { const r = await fetch(`${BASE}/contact/messages/${id}/lu`, { method: "PATCH", headers: hdr() }); if (r.ok) { notify("Lu"); loadContactMessages(); } else notify("Erreur", false); }
  async function supprimerMessage(id: number) { if (!confirm("Supprimer ?")) return; const r = await fetch(`${BASE}/contact/messages/${id}`, { method: "DELETE", headers: hdr() }); if (r.ok) { notify("Supprime"); loadContactMessages(); } else notify("Erreur", false); }
  async function envoyerReponse(e: React.FormEvent) { e.preventDefault(); if (!replyText.trim()) { notify("Ecrivez une reponse", false); return; } setSendingReply(true); try { const r = await fetch(`${BASE}/contact/messages/${replyModal.messageId}/repondre`, { method: "POST", headers: hdrJ(), body: JSON.stringify({ reponse: replyText }) }); if (r.ok) { notify("Envoye !"); setReplyModal({ open: false, messageId: 0, email: "", nom: "", prenom: "" }); setReplyText(""); loadContactMessages(); } else notify("Erreur", false); } catch { notify("Erreur", false); } setSendingReply(false); }
  async function changerStatutDemande(id: number, statut: string) { const body: any = { statut }; const r = await fetch(`${BASE}/demandes-service/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify(body) }); if (r.ok) { notify("Statut mis a jour"); setSelectedDemande(null); loadDemandes(); } else notify("Erreur", false); }
  async function accepterFormationDemande(demandeId: number) { const r = await fetch(`${BASE}/demandes-service/formation/${demandeId}/accept`, { method: "PATCH", headers: hdrJ() }); if (r.ok) { notify("Acceptee"); setSelectedDemande(null); loadDemandes(); loadFormations(); } else notify("Erreur", false); }
  async function refuserFormationDemande(demandeId: number) { if (!confirm("Refuser ?")) return; const r = await fetch(`${BASE}/demandes-service/formation/${demandeId}/reject`, { method: "PATCH", headers: hdrJ() }); if (r.ok) { notify("Refusee"); setSelectedDemande(null); loadDemandes(); loadFormations(); } else notify("Erreur", false); }
  async function notifierExperts(demandeId: number, expertIds: number[]) {
    try {
      const r = await fetch(`${BASE}/demandes-service/${demandeId}/notifier-experts`, { method: "POST", headers: hdrJ(), body: JSON.stringify({ expert_ids: expertIds }) });
      if (r.ok) {
        await changerStatutDemande(demandeId, "notifie_experts");
        notify(`${expertIds.length} expert(s) notifie(s)`);
        await loadDemandes();
        setSelectedDemande((prev: any) => prev && prev.id === demandeId ? { ...prev, experts_notifies: [...(prev.experts_notifies || []), ...expertIds] } : prev);
      } else {
        const err = await r.text();
        notify(`Erreur : ${err}`, false);
      }
    } catch { notify("Erreur reseau", false); }
  }
  function getDemandeDomaine(demande: any): string { if (demande.domaine) return demande.domaine; const match = demande.description?.match(/\[Domaine:\s*([^\]]+)\]/i); return match ? match[1] : "Autre"; }
  async function publierFormationExpert(id: number) { try { const r = await fetch(`${BASE}/formations/admin/${id}/publier`, { method: "PATCH", headers: hdrJ() }); if (r.ok) { notify("✅ Formation publiée !"); setSelectedFormationValidation(null); await loadFormations(); } } catch { notify("❌ Erreur", false); } }
  async function refuserFormationExpert(id: number) { if (!confirm("Refuser ?")) return; try { let r = await fetch(`${BASE}/formations/admin/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "refuse" }) }); if (!r.ok) r = await fetch(`${BASE}/formations/expert/statut/${id}`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "refuse" }) }); if (r.ok) { notify("Refusee"); setSelectedFormationValidation(null); await loadFormations(); } else notify("Erreur", false); } catch { notify("Erreur reseau", false); } }
  async function publierPodcastExpert(id: number) { try { let r = await fetch(`${BASE}/admin/podcasts/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "publie" }) }); if (!r.ok) r = await fetch(`${BASE}/podcasts/admin/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "publie" }) }); if (r.ok) { notify("Media publie !"); setSelectedPodcastValidation(null); await loadPodcasts(); } else notify("Erreur", false); } catch { notify("Erreur reseau", false); } }
  async function refuserPodcastExpert(id: number) { if (!confirm("Refuser ?")) return; try { let r = await fetch(`${BASE}/admin/podcasts/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "refuse" }) }); if (!r.ok) r = await fetch(`${BASE}/podcasts/admin/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "refuse" }) }); if (r.ok) { notify("Refuse"); setSelectedPodcastValidation(null); await loadPodcasts(); } else notify("Erreur", false); } catch { notify("Erreur reseau", false); } }
  async function publierFormation(id: number) { const r = await fetch(`${BASE}/formations/admin/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "publie" }) }); if (r.ok) notify("Publiee"); else notify("Erreur", false); loadFormations(); }
  async function archiverFormation(id: number) { const r = await fetch(`${BASE}/formations/admin/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "archive" }) }); if (r.ok) notify("Archivee"); else notify("Erreur", false); loadFormations(); }
  async function supprimerFormation(id: number) { if (!confirm("Supprimer ?")) return; const r = await fetch(`${BASE}/formations/admin/${id}`, { method: "DELETE", headers: hdr() }); if (r.ok) { notify("Supprimee"); loadFormations(); } else notify("Erreur", false); }
  async function publierPodcast(id: number) { const r = await fetch(`${BASE}/admin/podcasts/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "publie" }) }); if (r.ok) notify("Publie"); else notify("Erreur", false); loadPodcasts(); }
  async function archiverPodcast(id: number) { const r = await fetch(`${BASE}/admin/podcasts/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "archive" }) }); if (r.ok) notify("Archive"); else notify("Erreur", false); loadPodcasts(); }
  async function supprimerPodcast(id: number) { if (!confirm("Supprimer ?")) return; let r = await fetch(`${BASE}/admin/podcasts/${id}`, { method: "DELETE", headers: hdr() }); if (!r.ok) r = await fetch(`${BASE}/podcasts/admin/${id}`, { method: "DELETE", headers: hdr() }); if (r.ok) { notify("Supprime"); loadPodcasts(); } else notify("Erreur", false); }
  async function publierArticle(id: number) { const r = await fetch(`${BASE}/articles/admin/${id}/statut`, { method: "PATCH", headers: hdrJ(), body: JSON.stringify({ statut: "publie" }) }); if (r.ok) { notify("Publie"); loadArticles(); } else { const err = await r.text(); notify(`Erreur: ${err || "impossible"}`, false); } }
  async function supprimerArticle(id: number) { if (!confirm("Supprimer ?")) return; const r = await fetch(`${BASE}/articles/admin/${id}`, { method: "DELETE", headers: hdr() }); if (r.ok) { notify("Supprime"); loadArticles(); } else notify("Erreur", false); }

  const enAttenteExperts = experts.filter(e => e.statut === "en_attente");
  const enAttenteStartups = startups.filter(s => s.statut === "en_attente");
  const modificationsAtt = experts.filter(e => e.modification_demandee);
  const temosAttente = temoignages.filter(t => t.statut === "en_attente");
  const msgsNonLus = contactMsgs.filter(m => !m.is_read).length;
  const brouillons = articles.filter(a => a.statut === "brouillon").length;
  const formationsEnAttenteExpert = Array.isArray(formations) ? formations.filter(f => f.statut === "en_attente") : [];
  const podcastsEnAttenteExpert = podcasts.filter(p => p.statut !== "publie" && p.statut !== "archive");
  const totalNotifs = enAttenteExperts.length + enAttenteStartups.length + modificationsAtt.length + temosAttente.length + brouillons + formationsEnAttenteExpert.length + podcastsEnAttenteExpert.length + msgsNonLus + demandes.filter(d => d.statut === "en_attente").length;

  const navItems: { id: Tab; label: string; count?: number; color: string }[] = [
    { id: "dashboard", label: "Tableau de bord", color: C.teal },
    { id: "utilisateurs", label: "Utilisateurs", count: enAttenteExperts.length + enAttenteStartups.length, color: C.orange },
    { id: "demandes", label: "Demandes", count: demandes.filter(d => d.statut === "en_attente").length, color: C.blueM },
    { id: "proposition", label: "Proposition", count: formationsEnAttenteExpert.length + podcastsEnAttenteExpert.length, color: C.purple },
    { id: "services", label: "Services", count: 0, color: "#8B5CF6" },
    { id: "temoignages", label: "Temoignages", count: temosAttente.length, color: C.amber },
    { id: "contacts", label: "Messages", count: msgsNonLus, color: C.greenM },
    { id: "contenu_accueil", label: "Contenu d'accueil", color: "#8B5CF6" },
  ];

  if (loadingAuth) return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>Chargement...</div>;
  if (!realUser || realUser.role !== "admin") return null;

  return (
    <React.Fragment>
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:'DM Sans',sans-serif;background:${C.bg};color:${C.text};}
        .inp{width:100%;padding:9px 13px;border:1px solid ${C.border};border-radius:10px;font-family:'DM Sans',sans-serif;font-size:13px;transition:all .18s;background:#FAFCFE;color:${C.text};outline:none;}
        .inp:focus{border-color:${C.teal};box-shadow:0 0 0 3px ${C.teal}15;}
        textarea.inp{resize:vertical;}
        select.inp{cursor:pointer;}
        .lbl{font-size:10.5px;font-weight:700;color:${C.textSub};textTransform:uppercase;letter-spacing:1.2px;display:block;margin-bottom:5px;}
        .btn{font-family:'DM Sans',sans-serif;font-weight:600;border:none;border-radius:10px;cursor:pointer;padding:8px 16px;font-size:13px;transition:all .16s;display:inline-flex;align-items:center;gap:6px;line-height:1.4;}
        .btn-teal{background:${C.teal};color:#fff;}.btn-teal:hover{background:${C.tealD};}
        .btn-green{background:${C.greenL};color:${C.green};}.btn-green:hover{background:${C.greenM};color:#fff;}
        .btn-red{background:${C.redL};color:${C.red};}.btn-red:hover{background:${C.red};color:#fff;}
        .btn-blue{background:${C.blueL};color:${C.blue};}.btn-blue:hover{background:${C.blue};color:#fff;}
        .btn-cyan{background:${C.cyan};color:#fff;}.btn-cyan:hover{opacity:.9;}
        .btn-gray{background:#F1F5F9;color:${C.textSub};}.btn-gray:hover{background:${C.border};}
        .btn-orange{background:${C.orange};color:#fff;}.btn-orange:hover{opacity:.9;}
        .btn-purple{background:${C.purple};color:#fff;}.btn-purple:hover{opacity:.9;}
        .modal-bg{position:fixed;inset:0;background:rgba(27,58,75,.55);z-index:500;display:flex;alignItems:center;justifyContent:center;padding:24px;backdropFilter:blur(4px);}
        .modal{background:#fff;border-radius:24px;width:100%;max-width:700px;max-height:92vh;overflow-y:auto;box-shadow:0 28px 70px rgba(27,58,75,.22);}
        .upload-zone{display:block;border:2px dashed ${C.border};border-radius:12px;padding:16px;background:#F8FAFC;cursor:pointer;text-align:center;transition:border-color .2s;}
        .upload-zone:hover{border-color:${C.teal};}
        table{width:100%;border-collapse:collapse;}
        th{text-align:left;font-size:11px;font-weight:700;color:${C.textSub};textTransform:uppercase;padding:10px 16px;border-bottom:1px solid ${C.border};letter-spacing:.7px;white-space:nowrap;}
        td{padding:12px 16px;border-bottom:1px solid #F6F9FC;font-size:13px;color:${C.text};vertical-align:middle;}
        tr:last-child td{border-bottom:none;}
        tr:hover td{background:#F8FBFE;}
        ::-webkit-scrollbar{width:5px;height:5px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:${C.border};border-radius:99px;}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        @keyframes slideIn{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}
        .fade-in{animation:fadeIn .25s ease;}
        .sidebar-btn{width:100%;display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:10px;border:none;cursor:pointer;font-family:inherit;font-size:12.5px;font-weight:600;color:rgba(255,255,255,.5);background:transparent;transition:all .18s;text-align:left;position:relative;}
        .sidebar-btn:hover{background:rgba(255,255,255,.07);color:#fff;}
        .sidebar-btn.active{background:rgba(247,181,0,.14);color:#F7B500;font-weight:700;}
        .field-icon-wrap{position:relative;}
        .field-icon-wrap .field-icon{position:absolute;left:13px;top:50%;transform:translateY(-50%);color:#9CA3AF;font-size:14px;pointer-events:none;}
        .field-icon-wrap .inp{padding-left:38px;}
      `}</style>

      {toast.text && <div style={{ position: "fixed", top: 18, right: 18, zIndex: 9999, background: C.white, border: `1px solid ${toast.ok ? C.greenM + "50" : C.red + "50"}`, borderLeft: `4px solid ${toast.ok ? C.greenM : C.red}`, color: toast.ok ? C.green : C.red, borderRadius: 12, padding: "13px 18px", fontWeight: 600, fontSize: 13, boxShadow: "0 10px 36px rgba(0,0,0,.09)", maxWidth: 360, animation: "slideIn .2s ease" }}>{toast.text}</div>}

      {selectedExpert && <ModalExpertDetail expert={selectedExpert} onClose={() => setSelectedExpert(null)} onValider={(id: number) => valider("experts", id)} onRefuser={(id: number) => refuser("experts", id)} />}
      {selectedStartup && <ModalStartupDetail startup={selectedStartup} onClose={() => setSelectedStartup(null)} onValider={(id: number) => valider("startups", id)} onRefuser={(id: number) => refuser("startups", id)} />}
      {selectedDemande && <ModalDemandeService demande={selectedDemande} experts={experts} onNotifierExperts={notifierExperts} onAccepterFormation={accepterFormationDemande} onRefuserFormation={refuserFormationDemande} onClose={() => { setSelectedDemande(null); }} getDemandeDomaine={getDemandeDomaine} setSelectedExpertProfile={setSelectedExpertProfile} devisList={devisCache[selectedDemande?.id] || []} onLoadDevis={loadDevisForDemande} />}
      {selectedExpertProfile && <ModalExpertDetail expert={selectedExpertProfile} onClose={() => setSelectedExpertProfile(null)} onValider={(id: number) => valider("experts", id)} onRefuser={(id: number) => refuser("experts", id)} />}
      {showFormationForm && <FormationFormModal formation={editingFormation} onClose={() => { setShowFormationForm(false); setEditingFormation(null); }} onSave={() => loadFormations()} />}
      {showPodcastForm && <PodcastFormModal podcast={editingPodcast} onClose={() => { setShowPodcastForm(false); setEditingPodcast(null); }} onSave={() => loadPodcasts()} />}
      {showArticleModal && <ArticleFormModal editingArticle={editingArticle} categoriesPredefinies={["Developpement", "Intelligence artificielle", "Business", "Securite", "Design", "Autre"]} onClose={() => { setShowArticleModal(false); setEditingArticle(null); }} onSave={() => loadArticles()} />}
      {selectedFormationValidation && <ModalFormationValidation formation={selectedFormationValidation} onClose={() => setSelectedFormationValidation(null)} onValider={publierFormationExpert} onRefuser={refuserFormationExpert} />}
      {selectedPodcastValidation && <ModalPodcastValidation podcast={selectedPodcastValidation} onClose={() => setSelectedPodcastValidation(null)} onValider={publierPodcastExpert} onRefuser={refuserPodcastExpert} />}
      {replyModal.open && (
        <div className="modal-bg" onClick={() => setReplyModal({ ...replyModal, open: false })}>
          <div className="modal" style={{ maxWidth: 500 }} onClick={(e: any) => e.stopPropagation()}>
            <div style={{ padding: "18px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: "#FAFCFE", borderRadius: "24px 24px 0 0" }}>
              <span style={{ fontWeight: 600, fontSize: 16 }}>Repondre a {replyModal.prenom} {replyModal.nom}</span>
              <button className="btn btn-gray" style={{ padding: "5px 10px" }} onClick={() => setReplyModal({ ...replyModal, open: false })}>×</button>
            </div>
            <form onSubmit={envoyerReponse} style={{ padding: "22px 24px" }}>
              <div style={{ marginBottom: 12 }}><label className="lbl">Email</label><input className="inp" value={replyModal.email} disabled /></div>
              <div style={{ marginBottom: 16 }}><label className="lbl">Reponse *</label><textarea className="inp" rows={6} value={replyText} onChange={e => setReplyText(e.target.value)} required /></div>
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}><button type="button" className="btn btn-gray" onClick={() => setReplyModal({ ...replyModal, open: false })}>Annuler</button><button type="submit" className="btn btn-teal" disabled={sendingReply}>{sendingReply ? "Envoi en cours..." : "Envoyer"}</button></div>
            </form>
          </div>
        </div>
      )}
      {showMediaModal && <MediaModal media={editingMedia} onClose={() => { setShowMediaModal(false); setEditingMedia(null); }} onSave={() => loadMedias()} />}

      <div style={{ display: "flex", minHeight: "100vh" }}>
        <aside style={{ width: sideCollapsed ? 64 : 240, background: C.sidebar, display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh", flexShrink: 0, transition: "width .22s cubic-bezier(.22,1,.36,1)", overflow: "hidden", zIndex: 90 }}>
          <div style={{ padding: "12px 10px 8px", borderBottom: "1px solid rgba(255,255,255,.07)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 8 }}>
              <div style={{ width: 32, height: 32, background: "#F7B500", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "#0A2540", fontSize: 10, flexShrink: 0 }}>BEH</div>
              {!sideCollapsed && <div><div style={{ color: "#fff", fontWeight: 700, fontSize: 12.5 }}>Espace Admin</div><div style={{ color: "rgba(255,255,255,.3)", fontSize: 10 }}>Business Expert Hub</div></div>}
            </div>
            <button onClick={() => router.push("/")} style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 8, border: "1px solid rgba(255,255,255,.09)", cursor: "pointer", background: "rgba(255,255,255,.04)", color: "rgba(255,255,255,.6)", fontSize: 11.5, fontWeight: 600, fontFamily: "inherit", transition: "all .18s" }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(247,181,0,.12)"; e.currentTarget.style.color = "#F7B500"; e.currentTarget.style.borderColor = "rgba(247,181,0,.25)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,.04)"; e.currentTarget.style.color = "rgba(255,255,255,.6)"; e.currentTarget.style.borderColor = "rgba(255,255,255,.09)"; }}>
              <FaArrowLeft size={10} style={{ flexShrink: 0 }} />{!sideCollapsed && <span>Retour</span>}
            </button>
          </div>

          <div style={{ margin: "8px 8px", background: "rgba(247,181,0,.07)", border: "1px solid rgba(247,181,0,.15)", borderRadius: 12, padding: "10px 12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ position: "relative", flexShrink: 0 }}>
                <div style={{ width: sideCollapsed ? 32 : 40, height: sideCollapsed ? 32 : 40, borderRadius: "50%", background: "#F7B500", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: sideCollapsed ? 12 : 15, color: "#0A2540", border: "2px solid rgba(247,181,0,.5)" }}>
                  {realUser?.prenom?.[0]}{realUser?.nom?.[0]}
                </div>
                <div style={{ position: "absolute", bottom: 0, right: 0, width: 9, height: 9, borderRadius: "50%", background: isOnline ? "#10B981" : "#EF4444", border: "2px solid #1B3A4B" }} />
              </div>
              {!sideCollapsed && (
                <div style={{ overflow: "hidden", flex: 1 }}>
                  <div style={{ color: "#fff", fontWeight: 600, fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{realUser?.prenom} {realUser?.nom}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 3 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: isOnline ? "#10B981" : "#EF4444" }} />
                    <span style={{ fontSize: 10, fontWeight: 600, color: isOnline ? "#10B981" : "#EF4444" }}>{isOnline ? "Connecte" : "Hors ligne"}</span>
                    <span style={{ fontSize: 10, color: "rgba(255,255,255,.25)", marginLeft: "auto" }}>Admin</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <nav style={{ flex: 1, padding: "6px 8px", overflowY: "auto" }}>
            {navItems.map(item => {
              const isActive = tab === item.id;
              return (
                <button key={item.id} className={`sidebar-btn${isActive ? " active" : ""}`} onClick={() => setTab(item.id)} title={sideCollapsed ? item.label : ""} style={{ marginBottom: 1 }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: isActive ? item.color : "rgba(255,255,255,.18)", flexShrink: 0, display: "inline-block" }} />
                  {!sideCollapsed && <span style={{ flex: 1 }}>{item.label}</span>}
                  {item.count != null && item.count > 0 && (
                    <span style={{ background: item.color, color: "#fff", borderRadius: 99, padding: sideCollapsed ? "0 3px" : "1px 6px", fontSize: 9, fontWeight: 700, lineHeight: 1.8, position: sideCollapsed ? "absolute" : "static", top: sideCollapsed ? 2 : undefined, right: sideCollapsed ? 2 : undefined, minWidth: 15, textAlign: "center" }}>
                      {item.count}
                    </span>
                  )}
                  {isActive && <div style={{ position: "absolute", left: 0, top: "20%", bottom: "20%", width: 2.5, background: item.color, borderRadius: "0 3px 3px 0" }} />}
                </button>
              );
            })}
          </nav>

          <div style={{ padding: "8px", borderTop: "1px solid rgba(255,255,255,.06)" }}>
            <button onClick={() => setSideCollapsed(!sideCollapsed)} className="sidebar-btn" style={{ marginBottom: 2, fontSize: 11 }}>
              <span style={{ fontSize: 11 }}>{sideCollapsed ? "→" : "←"}</span>
              {!sideCollapsed && <span>Reduire</span>}
            </button>
            <button onClick={() => { localStorage.removeItem("access_token"); localStorage.removeItem("user"); router.push("/"); }} className="sidebar-btn" style={{ fontSize: 11 }}>
              <span style={{ fontSize: 11 }}>🚪</span>
              {!sideCollapsed && <span>Deconnexion</span>}
            </button>
          </div>
        </aside>

        <div style={{ flex: 1, overflow: "auto", minWidth: 0 }}>
          <header style={{ background: C.white, borderBottom: `1px solid ${C.border}`, padding: "0 22px", height: 52, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 80, flexShrink: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 16, color: C.text }}>{navItems.find(n => n.id === tab)?.label}</div>
            <div style={{ display: "flex", gap: 9, alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5, background: isOnline ? "#ECFDF5" : "#FEF2F2", border: `1px solid ${isOnline ? "#A7F3D0" : "#FECACA"}`, borderRadius: 99, padding: "4px 11px" }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: isOnline ? "#10B981" : "#EF4444" }} />
                <span style={{ fontSize: 11, fontWeight: 600, color: isOnline ? "#059669" : "#DC2626" }}>{isOnline ? "En ligne" : "Hors ligne"}</span>
              </div>
              {totalNotifs > 0 && <div style={{ background: "#FEF3C7", color: "#B45309", border: "1px solid #FDE68A", borderRadius: 99, padding: "3px 10px", fontSize: 11, fontWeight: 600 }}>{totalNotifs} notification{totalNotifs > 1 ? "s" : ""}</div>}
              <button className="btn btn-gray" style={{ fontSize: 11, padding: "6px 12px" }} onClick={async () => { await loadAll(); await loadDemandes(); notify("Donnees actualisees"); }}>
                <FaSync size={10} /> Actualiser
              </button>
            </div>
          </header>

          <main style={{ padding: "24px" }}>
            {loading ? (
              <div style={{ textAlign: "center", padding: "80px 0", color: C.textSub }}><div style={{ width: 36, height: 36, border: `3px solid ${C.teal}`, borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 12px" }} />Chargement...</div>
            ) : (
              <div className="fade-in">
                {tab === "dashboard" && <BIDashboardView experts={experts} startups={startups} temoignages={temoignages} demandes={demandes} formations={formations} podcasts={podcasts} articles={articles} setTab={setTab} isOnline={isOnline} />}
                {tab === "utilisateurs" && <UtilisateursView startups={startups} experts={experts} token={tokenVal()} onValiderStartup={(id: number) => valider("startups", id)} onRefuserStartup={(id: number) => refuser("startups", id)} onValiderExpert={(id: number) => valider("experts", id)} onRefuserExpert={(id: number) => refuser("experts", id)} onSetSelectedStartup={setSelectedStartup} onSetSelectedExpert={setSelectedExpert} modificationsAtt={modificationsAtt} onValiderModification={validerModification} onRefuserModification={refuserModification} />}
                {tab === "demandes" && <DemandesStartupsView demandes={demandes} experts={experts} onOpenDemande={(d: any) => { setSelectedDemande(d); }} onLoadDevisForDemande={loadDevisForDemande} />}
                {tab === "proposition" && <PropositionExpertView formationsEnAttente={formationsEnAttenteExpert} podcastsEnAttente={podcastsEnAttenteExpert} onExaminerFormation={setSelectedFormationValidation} onValiderFormation={publierFormationExpert} onRefuserFormation={refuserFormationExpert} onExaminerPodcast={setSelectedPodcastValidation} onValiderPodcast={publierPodcastExpert} onRefuserPodcast={refuserPodcastExpert} />}
                {tab === "services" && <ServicesView 
                  formations={formations} 
                  podcasts={podcasts}
                  onPublierFormation={publierFormation}
                  onArchiverFormation={archiverFormation}
                  onSupprimerFormation={supprimerFormation}
                  onEditFormation={(f: any) => { setEditingFormation(f); setShowFormationForm(true); }}
                  onAddFormation={() => { setEditingFormation(null); setShowFormationForm(true); }}
                  onPublierPodcast={publierPodcast}
                  onArchiverPodcast={archiverPodcast}
                  onSupprimerPodcast={supprimerPodcast}
                  onEditPodcast={(p: any) => { setEditingPodcast(p); setShowPodcastForm(true); }}
                  onAddPodcast={() => { setEditingPodcast(null); setShowPodcastForm(true); }}
                />}
                {tab === "temoignages" && (
                  <div>
                    <h1 style={{ fontSize: 20, fontWeight: 800, color: C.text, marginBottom: 20 }}>Temoignages ({temoignages.length})</h1>
                    {temoignages.length === 0 ? <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, padding: "56px 0", textAlign: "center", color: C.textSub }}>Aucun temoignage</div> : temoignages.map((t: any) => (
                      <div key={t.id} style={{ background: C.white, border: `1px solid ${t.statut === "en_attente" ? C.amber + "40" : t.statut === "valide" ? C.greenM + "30" : C.border}`, borderRadius: 16, padding: "16px 18px", marginBottom: 12, display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 9 }}><Avatar prenom={t.user?.prenom} nom={t.user?.nom} size={36} color={C.amber} /><div><div style={{ fontWeight: 600, fontSize: 13.5 }}>{t.user?.prenom} {t.user?.nom}</div><div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>{[1,2,3,4,5].map(s => <span key={s} style={{ color: s <= (t.note || 5) ? C.amber : C.border, fontSize: 13 }}>★</span>)}<span style={{ fontSize: 11, color: C.textSub }}>· {new Date(t.createdAt).toLocaleDateString("fr-FR")}</span></div></div></div>
                          <div style={{ background: "#F8FAFC", borderRadius: 9, padding: "11px 13px" }}><p style={{ fontSize: 13.5, color: "#334155", lineHeight: 1.72, fontStyle: "italic", margin: 0 }}>"{t.texte}"</p></div>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 7, alignItems: "flex-end" }}><StatusBadge statut={t.statut === "valide" ? "publie" : t.statut === "refuse" ? "refuse" : "en_attente"} /><div style={{ display: "flex", gap: 5 }}>{t.statut === "en_attente" && <React.Fragment><button className="btn btn-green" style={{ fontSize: 12 }} onClick={() => validerTemo(t.id)}>Publier</button><button className="btn btn-red" style={{ fontSize: 12 }} onClick={() => refuserTemo(t.id)}>Refuser</button></React.Fragment>}<button className="btn btn-gray" style={{ fontSize: 12, padding: "5px 9px" }} onClick={() => supprimerTemo(t.id)}>Supprimer</button></div></div>
                      </div>
                    ))}
                  </div>
                )}
                {tab === "contacts" && (
                  <div>
                    <h1 style={{ fontSize: 20, fontWeight: 800, color: C.text, marginBottom: 20 }}>Messages ({contactMsgs.length}) — <span style={{ color: C.greenM }}>{msgsNonLus} non lus</span></h1>
                    {contactMsgs.length === 0 ? <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, padding: "56px 0", textAlign: "center", color: C.textSub }}>Aucun message</div> : contactMsgs.map((msg: any) => (
                      <div key={msg.id} style={{ background: C.white, border: `1px solid ${msg.is_read ? C.border : C.greenM + "35"}`, borderRadius: 16, padding: "16px 18px", marginBottom: 12, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 9 }}><Avatar prenom={msg.prenom} nom={msg.nom} size={40} color={C.greenM} /><div><div style={{ fontWeight: 600, fontSize: 14 }}>{msg.prenom} {msg.nom}</div><div style={{ fontSize: 11.5, color: C.textSub }}>{msg.email}</div></div>{!msg.is_read && <span style={{ background: C.greenL, color: C.green, borderRadius: 99, padding: "2px 9px", fontSize: 10.5, fontWeight: 600 }}>NOUVEAU</span>}</div>
                          <div style={{ background: "#F8FAFC", borderRadius: 9, padding: "11px 13px", marginBottom: 7 }}><div style={{ fontSize: 12, color: C.textSub, marginBottom: 5 }}><strong>{msg.subject}</strong></div><p style={{ fontSize: 13.5, color: "#334155", lineHeight: 1.7, margin: 0 }}>{msg.message}</p></div>
                          {msg.admin_reply && <div style={{ background: C.blueL, borderRadius: 9, padding: "11px 13px", borderLeft: `3px solid ${C.blueM}` }}><div style={{ fontSize: 11.5, fontWeight: 600, color: C.blue, marginBottom: 4 }}>Reponse envoyee</div><p style={{ fontSize: 13, color: "#1E3A8A", lineHeight: 1.7, margin: 0 }}>{msg.admin_reply}</p></div>}
                        </div>
                        <div style={{ display: "flex", gap: 6, flexDirection: "column", alignItems: "flex-end" }}>
                          {!msg.is_read && <button className="btn btn-green" style={{ fontSize: 12 }} onClick={() => marquerLu(msg.id)}>Marquer lu</button>}
                          <button className="btn btn-blue" style={{ fontSize: 12 }} onClick={() => setReplyModal({ open: true, messageId: msg.id, email: msg.email, nom: msg.nom, prenom: msg.prenom })}>Repondre</button>
                          <button className="btn btn-red" style={{ fontSize: 12 }} onClick={() => supprimerMessage(msg.id)}>Supprimer</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {tab === "contenu_accueil" && <ContenuAccueilView token={tokenVal()} articles={articles} medias={medias} onPublierArticle={publierArticle} onSupprimerArticle={supprimerArticle} onEditArticle={(a: any) => { setEditingArticle(a); setShowArticleModal(true); }} onAddArticle={() => { setEditingArticle(null); setShowArticleModal(true); }} onEditMedia={(m: any) => { setEditingMedia(m); setShowMediaModal(true); }} onSupprimerMedia={supprimerMedia} onAddMedia={() => { setEditingMedia(null); setShowMediaModal(true); }} />}
              </div>
            )}
          </main>

          <footer style={{ background: "#0A2540", padding: "14px 24px", borderTop: "1px solid rgba(255,255,255,.07)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, flexShrink: 0 }}>
            <p style={{ fontSize: 11.5, color: "rgba(255,255,255,.3)", margin: 0 }}>© 2026 Business Expert Hub — Tous droits reserves</p>
            <p style={{ color: "rgba(255,255,255,.18)", fontSize: 11, margin: 0 }}>Tarifs en Dinar Tunisien (HT)</p>
          </footer>
        </div>
      </div>
    </React.Fragment>
  );
}