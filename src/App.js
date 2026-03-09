import React, { useState, useMemo } from "react";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  PieChart, Pie, Cell,
} from "recharts";

// Fonts loaded via index.html

// ─── Palette ──────────────────────────────────────────────────────────────────
const A = { bg:"#F4F2EE", bg2:"#FFFFFF", teal:"#4A9090", cream:"#1A1A2E" };
const CARD = { background:"rgba(0,0,0,0.02)", border:"1px solid rgba(127,177,177,0.1)", borderRadius:10, padding:"18px 20px" };
const LBL  = { fontSize:10, fontFamily:"'Outfit',sans-serif", fontWeight:600, letterSpacing:"0.12em", textTransform:"uppercase", color:"rgba(26,26,46,0.42)", marginBottom:8 };
const AX   = { tick:{fill:"rgba(26,26,46,0.28)",fontSize:10,fontFamily:"'DM Mono'"}, axisLine:false, tickLine:false };

// ─── Date dimensions ─────────────────────────────────────────────────────────
const ALL_MONTHS = ["Jul","Aug","Sep","Oct","Nov","Dec","Jan","Feb","Mar"];
// 9 months × 4 weeks = 36 weeks of seed data
const ALL_WEEKS = ALL_MONTHS.flatMap((m,mi) =>
  [1,2,3,4].map(w => ({ label:`${m} W${w}`, month:m, monthIdx:mi, week:w }))
);

// ─── Market maps ──────────────────────────────────────────────────────────────
const BRAND_MARKETS = {
  "Postman Law":      [{label:"All",key:"all"},{label:"Chicago, IL",key:"chicago"},{label:"Cincinnati, OH",key:"cincinnati"},{label:"Denver, CO",key:"denver"},{label:"Minneapolis, MN",key:"minneapolis"}],
  "Wettermark Keith": [{label:"All",key:"all"},{label:"Birmingham, AL",key:"birmingham"},{label:"Dothan, AL",key:"dothan"},{label:"Huntsville, AL",key:"huntsville"},{label:"Montgomery, AL",key:"montgomery"},{label:"Chattanooga, TN",key:"chattanooga"},{label:"Knoxville, TN",key:"knoxville"},{label:"Panama City, FL",key:"panamacity"}],
  "Keller Postman":   [{label:"All",key:"all"},{label:"New York, NY",key:"newyork"},{label:"Los Angeles, CA",key:"losangeles"},{label:"Chicago, IL",key:"chicago"},{label:"Houston, TX",key:"houston"},{label:"Phoenix, AZ",key:"phoenix"}],
  "Lerner & Rowe":    [{label:"All",key:"all"},{label:"Phoenix, AZ",key:"phoenix"},{label:"Tucson, AZ",key:"tucson"},{label:"Las Vegas, NV",key:"lasvegas"},{label:"Albuquerque, NM",key:"abq"}],
};
const KW_CATS = ["car accident lawyer","personal injury attorney","truck accident lawyer","workers comp attorney","wrongful death lawyer","slip and fall lawyer"];

// ─── Seed helpers ─────────────────────────────────────────────────────────────
const r  = (b,n,m=1) => Math.round((b + Math.random()*n) * m);
const rF = (b,n)     => +((b + Math.random()*n).toFixed(1));
const rP = (lo,hi)   => Math.round(Math.random()*(hi-lo)+lo);
const pick = arr     => arr[Math.floor(Math.random()*arr.length)];

function seedWeekly(monthFn, mul=1) {
  // monthFn(monthIdx) → base value for that month
  return ALL_WEEKS.map(w => ({
    ...w,
    value: Math.round(monthFn(w.monthIdx) * (0.85 + Math.random()*0.3) * mul),
  }));
}

function seedKW(markets, mul) {
  const res = {};
  markets.forEach(m => {
    if (m.key==="all") return;
    const city = m.label.split(",")[0];
    res[m.key] = KW_CATS.map(kw => {
      const vol=r(800,4000,mul), rank=r(2,18), prev=rank+r(-3,6);
      const aiOv=Math.random()>0.35;
      return { keyword:`${kw} ${city}`, volume:vol, rank, rankDelta:prev-rank,
        cpc:`$${rF(8,30).toFixed(2)}`, difficulty:r(40,40),
        clicks:Math.round(vol*(Math.random()*0.08+0.02)),
        conversions:r(2,18), aiOverview:aiOv, brandInAI:aiOv&&Math.random()>0.45 };
    }).sort((a,b)=>a.rank-b.rank);
  });
  res.all = markets.filter(m=>m.key!=="all")
    .flatMap(m=>(res[m.key]||[]).slice(0,2).map(k=>({...k,market:m.label})))
    .sort((a,b)=>a.rank-b.rank);
  return res;
}

const SENTIMENT_TOPICS = ["Client Reviews","Case Results Coverage","Attorney Profiles","Community Involvement","Legal News Mentions","Social Media Buzz"];
const SOCIAL_PLATFORMS = ["Twitter/X","Reddit","News","Facebook","Instagram","LinkedIn"];

function seedMarketListening(markets, mul) {
  const result = {};
  markets.filter(m=>m.key!=="all").forEach(m => {
    result[m.key] = {
      market: m.label,
      totalMentions: r(120,300,mul),
      sentimentPos: rP(42,72),
      sentimentNeu: rP(18,28),
      get sentimentNeg() { return 100 - this.sentimentPos - this.sentimentNeu; },
      sentimentScore: rF(3.2,1.4),
      shareOfVoice: rP(8,28),
      weeklyMentions: ALL_WEEKS.map(w=>({ ...w, mentions:r(8+w.monthIdx*0.5,18,mul), sentiment:rF(3.0,1.6) })),
      topTopics: SENTIMENT_TOPICS.map(t=>({ topic:t, mentions:r(12,60,mul), sentiment:rF(2.8,2.0), platform:pick(SOCIAL_PLATFORMS) })).sort((a,b)=>b.mentions-a.mentions),
      platforms: SOCIAL_PLATFORMS.map(p=>({ platform:p, mentions:r(10,80,mul), sentimentPos:rP(35,75), trend:rP(-8,18) })),
    };
  });
  return result;
}

function seedBrand(name, ac, mul=1) {
  const mkts = BRAND_MARKETS[name]||[{label:"All",key:"all"}];
  const esp = name==="Wettermark Keith" ? "ActiveCampaign" : "MailChimp";
  const comps = name==="Postman Law"?["Morgan & Morgan","Jacoby & Meyers","Rosenfeld Injury","Salvi Schostok"]:
                name==="Wettermark Keith"?["Morris Bart","Kenneth Fink","Injury Lawyers AL","Warren & Simpson"]:
                name==="Keller Postman"?["Quinn Emanuel","Boies Schiller","Hausfeld LLP","Cohen Milstein"]:
                ["Gallagher & Kennedy","Wattel & York","Phillips Law","Begam Mitchell"];

  // monthly trend helper
  const mo = (base,noise) => ALL_MONTHS.map((_,i)=>({ month:ALL_MONTHS[i], value:r(base+i*Math.round(base*0.04),noise,mul) }));
  const mof = (fields) => ALL_MONTHS.map((_,i)=>({ month:ALL_MONTHS[i], ...Object.fromEntries(Object.entries(fields).map(([k,[b,n]])=>[k,r(b+i*Math.round(b*0.03),n,mul)])) }));
  const wkf = (fields) => ALL_WEEKS.map(w=>({ ...w, ...Object.fromEntries(Object.entries(fields).map(([k,[b,n]])=>[k,r(b+w.monthIdx*Math.round(b*0.015),n,mul)])) }));

  return {
    name, accentColor:ac, mul, esp,
    integrations:{semrush:"connected",ga4:"connected",gsc:"connected",oneup:"connected",
      hubspot:esp==="MailChimp"?"pending":"pending", mailchimp:esp==="MailChimp"?"pending":"n/a",
      activecampaign:esp==="ActiveCampaign"?"pending":"n/a",
      callrail:"pending",cision:["Postman Law","Keller Postman"].includes(name)?"pending":"disconnected",
      gravityforms:"pending",meta:"pending",linkedin:"pending",sigma:"pending"},

    seo:{
      keywords:r(1240,300,mul), rankAvg:+((18.4/mul).toFixed(1)), domainAuthority:r(42,8,mul), backlinks:r(3800,800,mul),
      monthly: mof({sessions:[4200,400],impressions:[28000,2000],clicks:[1800,200],conversions:[88,20]}),
      weekly:  wkf({sessions:[1050,200],impressions:[7000,800],clicks:[450,100],conversions:[22,10]}),
      topPages:[{page:"/practice-areas",sessions:r(1240,200,mul),conversions:r(38,10,mul),rank:3},{page:"/case-results",sessions:r(980,150,mul),conversions:r(52,12,mul),rank:7},{page:"/locations",sessions:r(820,120,mul),conversions:r(41,10,mul),rank:9},{page:"/contact",sessions:r(610,80,mul),conversions:r(18,6,mul),rank:15}],
      keywordsByMarket:seedKW(mkts,mul), markets:mkts,
    },

    aiSearch:{
      overviewPresencePct:rP(28,62), brandCitedPct:rP(8,31), clicksLostMonthly:r(1400,2800,mul),
      perplexityMentions:r(12,40,mul), chatGPTMentions:r(8,30,mul), aiShareOfVoice:rP(5,22),
      monthly: mof({overviewPresence:[22,8],brandCited:[6,5],clicksLost:[1100,300],aiMentions:[14,8],organicClicks:[1600,300]}),
      weekly:  wkf({overviewPresence:[22,4],brandCited:[6,3],clicksLost:[275,80],aiMentions:[4,3],organicClicks:[400,80]}),
      competitorAI:comps.map(c=>({name:c,overviewPct:rP(10,55),chatGPTPct:rP(5,40),perplexityPct:rP(3,35),citedCount:r(4,28)})),
      keywordAIBreakdown:KW_CATS.map(kw=>({keyword:kw,hasOverview:Math.random()>0.3,brandCited:Math.random()>0.55,competitorCited:Math.random()>0.4,clicksLost:r(40,320),opportunity:["High","Medium","Low"][Math.floor(Math.random()*3)]})),
    },

    social:{
      followers:r(12400,3000,mul), reach:r(84000,20000,mul), engRate:rF(3.8*mul*0.7,0.5), clicks:r(2100,500,mul),
      monthly: mof({reach:[9200,600],engagements:[820,80],linkClicks:[210,30],conversions:[22,8]}),
      weekly:  wkf({reach:[2300,300],engagements:[205,40],linkClicks:[52,15],conversions:[6,3]}),
      channels:[
        {name:"LinkedIn", reach:r(38000,8000,mul),eng:r(2100,400,mul),impressions:r(62000,12000,mul),followers:r(4200,1000,mul),conversions:r(44,10,mul),source:"direct"},
        {name:"Instagram",reach:r(28000,6000,mul),eng:r(4200,600,mul),impressions:r(48000,8000,mul),followers:r(6800,1500,mul),conversions:r(18,6,mul), source:"direct"},
        {name:"Facebook", reach:r(18000,4000,mul),eng:r(1400,300,mul),impressions:r(32000,6000,mul),followers:r(5200,1200,mul),conversions:r(14,4,mul), source:"direct"},
        {name:"Twitter/X",reach:r(10000,2000,mul),eng:r(640,100,mul), impressions:r(18000,4000,mul),followers:r(2100,500,mul), conversions:r(8,3,mul),  source:"oneup"},
      ],
    },

    email:{
      subscribers:r(8200,2000,mul), openRate:+((28.4*(mul>1?.9:1)).toFixed(1)), clickRate:+((4.2*mul*0.8).toFixed(1)), conversions:r(142,30,mul), esp,
      monthly: mof({sent:[3400,200],opens:[960,80],clicks:[142,20],conversions:[18,6]}),
      weekly:  wkf({sent:[850,80],opens:[240,40],clicks:[36,10],conversions:[5,3]}),
      campaigns:[{name:"Monthly Newsletter",sent:r(8200,500,mul),openRate:"31.2%",clickRate:"5.1%",conversions:r(48,12,mul)},{name:"Case Win Spotlight",sent:r(8100,500,mul),openRate:"44.8%",clickRate:"8.2%",conversions:r(62,15,mul)},{name:"Re-engagement",sent:r(2800,300,mul),openRate:"18.4%",clickRate:"2.9%",conversions:r(14,4,mul)},{name:"Practice Area Digest",sent:r(8150,500,mul),openRate:"24.1%",clickRate:"3.8%",conversions:r(22,6,mul)}],
    },

    intakes:{
      totalIntakes:r(280,120,mul), formFills:r(180,80,mul), callIntakes:r(100,40,mul), convRate:rF(2.8,2.4), costPerIntake:r(42,30),
      monthly: mof({formFills:[160,40],calls:[88,25],total:[248,60]}),
      weekly:  wkf({formFills:[40,15],calls:[22,10],total:[62,20]}),
      bySource:[{source:"Organic Search",intakes:r(112,40,mul),pct:rP(34,44)},{source:"Organic Social",intakes:r(42,20,mul),pct:rP(12,18)},{source:"Email",intakes:r(38,15,mul),pct:rP(10,16)},{source:"Direct",intakes:r(52,20,mul),pct:rP(14,20)},{source:"Referral",intakes:r(28,12,mul),pct:rP(8,14)}],
      forms:[{name:"Homepage Free Consultation",fills:r(88,30,mul),convRate:`${rF(4,3).toFixed(1)}%`,source:"Gravity Forms"},{name:"Practice Area Pages",fills:r(52,20,mul),convRate:`${rF(3,2).toFixed(1)}%`,source:"Gravity Forms"},{name:"Contact Page",fills:r(32,15,mul),convRate:`${rF(2,2).toFixed(1)}%`,source:"Typeform"},{name:"Blog CTA",fills:r(18,10,mul),convRate:`${rF(1,1.5).toFixed(1)}%`,source:"Gravity Forms"}],
    },

    events:{
      totalEvents:r(14,4,mul), totalSpend:r(128000,40000,mul), totalLeads:r(342,80,mul), totalSignups:r(218,60,mul),
      totalImpressions:r(280000,60000,mul), totalPressReach:r(1800000,400000,mul), totalPressHits:r(24,8,mul),
      monthly: mof({spend:[12000,3000],leads:[32,10],signups:[20,6],impressions:[28000,5000],pressReach:[180000,30000]}),
      weekly:  wkf({spend:[3000,800],leads:[8,4],signups:[5,3],impressions:[7000,2000],pressReach:[45000,8000]}),
      items:[
        {name:"Legal Innovation Summit",date:"Oct 2024",type:"Conference",spend:r(28000,5000,mul),leads:r(82,20,mul),signups:r(54,14,mul),impressions:r(64000,10000,mul),pressReach:r(420000,80000,mul),pressHits:r(6,2,mul),status:"completed"},
        {name:"TV Sponsorship – Local", date:"Nov 2024",type:"Media Buy", spend:r(45000,8000,mul),leads:r(124,30,mul),signups:r(88,20,mul),impressions:r(98000,15000,mul),pressReach:r(680000,100000,mul),pressHits:0,status:"completed"},
        {name:"Trial Lawyers Expo",     date:"Jan 2025",type:"Conference",spend:r(18000,4000,mul),leads:r(54,12,mul),signups:r(38,10,mul),impressions:r(38000,8000,mul),pressReach:r(220000,40000,mul),pressHits:r(4,2,mul),status:"completed"},
        {name:"Highway Billboard",      date:"Feb 2025",type:"OOH",       spend:r(12000,3000,mul),leads:r(38,10,mul),signups:r(22,6,mul),impressions:r(42000,8000,mul),pressReach:0,pressHits:0,status:"active"},
        {name:"Podcast Sponsorship",    date:"Mar 2025",type:"Media Buy", spend:r(8000,2000,mul),leads:r(22,8,mul),signups:r(14,4,mul),impressions:r(18000,4000,mul),pressReach:r(95000,20000,mul),pressHits:r(2,1,mul),status:"active"},
        {name:"Meals on Wheels",        date:"Mar 2025",type:"Sponsorship",spend:r(3500,800,mul),leads:r(12,5,mul),signups:r(8,3,mul),impressions:r(8000,2000,mul),pressReach:r(22000,5000,mul),pressHits:r(2,1,mul),status:"active"},
        {name:"ABA Annual Meeting",     date:"Aug 2025",type:"Conference",spend:r(24000,5000,mul),leads:0,signups:0,impressions:0,pressReach:0,pressHits:0,status:"planned"},
        {name:"Q3 PR Campaign",         date:"Sep 2025",type:"PR",        spend:r(15000,3000,mul),leads:0,signups:0,impressions:0,pressReach:0,pressHits:0,status:"planned"},
      ],
      byMarket: Object.fromEntries(
        (BRAND_MARKETS[name]||[]).filter(m=>m.key!=="all").map(m=>([m.key, {
          market:m.label, events:r(3,5,mul), spend:r(18000,8000,mul), leads:r(42,20,mul),
          signups:r(28,12,mul), impressions:r(38000,12000,mul), sentimentScore:rF(3.2,1.4),
          sentimentPos:rP(42,70), mentions:r(60,100,mul),
          topEvent: pick(["Community 5K","Local TV Spot","Billboard","Charity Gala","Podcast Ad","Radio Buy"]),
        }]))
      ),
      marketListening: seedMarketListening(BRAND_MARKETS[name]||[], mul),
    },

    partnerships:{
      totalSpend: r(280000,80000,mul),
      totalReach:  r(4200000,1000000,mul),
      totalLeads:  r(480,120,mul),
      totalSignups:r(310,80,mul),
      monthly: mof({iheart_reach:[180000,40000],audacy_reach:[140000,30000],direct_reach:[62000,15000],leads:[42,12],signups:[28,8]}),
      weekly:  wkf({iheart_reach:[45000,12000],audacy_reach:[35000,9000],direct_reach:[15000,4000],leads:[11,4],signups:[7,3]}),
      partners:[
        {name:"iHeart Radio", type:"iHeart", spend:r(120000,30000,mul), reach:r(1800000,400000,mul), leads:r(180,40,mul), signups:r(120,30,mul), cpl:r(28,15), sentiment:rF(3.8,0.8), sov:rP(18,35), campaigns:[
          {name:"Morning Drive Spots – Q1", spend:r(42000,8000,mul), reach:r(680000,100000,mul), leads:r(62,15,mul), signups:r(42,10,mul), status:"completed"},
          {name:"Weekend Injury Law Series", spend:r(38000,8000,mul), reach:r(580000,90000,mul), leads:r(54,12,mul), signups:r(36,9,mul),  status:"completed"},
          {name:"Primetime Sponsorship Q2", spend:r(40000,8000,mul), reach:r(540000,80000,mul), leads:r(64,15,mul), signups:r(42,10,mul), status:"active"},
        ]},
        {name:"Audacy", type:"Audacy", spend:r(95000,25000,mul), reach:r(1400000,300000,mul), leads:r(140,35,mul), signups:r(92,22,mul), cpl:r(32,12), sentiment:rF(3.6,0.9), sov:rP(14,28), campaigns:[
          {name:"Drive Time Ads – Jan/Feb",  spend:r(32000,7000,mul), reach:r(480000,80000,mul), leads:r(48,12,mul), signups:r(32,8,mul),  status:"completed"},
          {name:"Sports Talk Sponsorship",   spend:r(28000,6000,mul), reach:r(420000,70000,mul), leads:r(38,10,mul), signups:r(26,7,mul),  status:"completed"},
          {name:"Evening Legal Segment Q2",  spend:r(35000,7000,mul), reach:r(500000,80000,mul), leads:r(54,13,mul), signups:r(34,8,mul),  status:"active"},
        ]},
        {name:"Direct In-Market", type:"Direct", spend:r(65000,20000,mul), reach:r(1000000,250000,mul), leads:r(160,40,mul), signups:r(98,25,mul), cpl:r(18,8), sentiment:rF(4.1,0.6), sov:rP(10,22), campaigns:[
          {name:"Meals on Wheels Sponsorship", spend:r(3500,800,mul),  reach:r(22000,5000,mul),   leads:r(12,4,mul),  signups:r(8,3,mul),   status:"active"},
          {name:"Local Bar Association",       spend:r(4200,1000,mul), reach:r(8000,2000,mul),    leads:r(18,5,mul),  signups:r(12,4,mul),  status:"active"},
          {name:"Community 5K Sponsor",        spend:r(2800,600,mul),  reach:r(14000,3000,mul),   leads:r(8,3,mul),   signups:r(6,2,mul),   status:"completed"},
          {name:"Local Podcast (Market)",      spend:r(6000,1500,mul), reach:r(28000,6000,mul),   leads:r(22,6,mul),  signups:r(14,4,mul),  status:"active"},
          {name:"Chamber of Commerce Event",   spend:r(3200,700,mul),  reach:r(6000,1500,mul),    leads:r(14,4,mul),  signups:r(9,3,mul),   status:"completed"},
          {name:"Legal Aid Charity Gala",      spend:r(8000,2000,mul), reach:r(18000,4000,mul),   leads:r(28,7,mul),  signups:r(18,5,mul),  status:"completed"},
        ]},
      ],
    },

    brandPerf:{
      npsScore:     rP(42,72),
      sentimentPos: rP(52,78),
      sentimentNeu: rP(14,24),
      get sentimentNeg() { return 100-this.sentimentPos-this.sentimentNeu; },
      brandSearchVol: r(8200,3000,mul),
      shareOfVoice:   rP(18,42),
      prMentions:     r(82,40,mul),
      prReach:        r(2800000,800000,mul),
      socialMentions: r(420,150,mul),
      monthly: mof({brandSearch:[820,120],sov:[18,4],mentions:[28,8],socialMentions:[42,12],nps:[52,6]}),
      weekly:  wkf({brandSearch:[205,50],sov:[18,3],mentions:[7,3],socialMentions:[11,4],nps:[52,4]}),
      competitors: comps.map(c=>({ name:c, sov:rP(8,36), sentiment:rF(3.0,1.2), mentions:r(60,80), searchVol:r(6000,4000) })),
      prItems:[
        {outlet:"Legal News Today",  date:"Feb 2025",type:"Feature",  reach:r(280000,80000,mul), sentiment:"positive",topic:"Case Result"},
        {outlet:"Law360",            date:"Jan 2025",type:"Mention",  reach:r(180000,60000,mul), sentiment:"positive",topic:"Firm News"},
        {outlet:"Local ABC News",    date:"Mar 2025",type:"TV Segment",reach:r(420000,100000,mul),sentiment:"positive",topic:"Community"},
        {outlet:"JD Supra",          date:"Feb 2025",type:"Article",  reach:r(95000,30000,mul),  sentiment:"neutral", topic:"Legal Trends"},
        {outlet:"Martindale-Hubbell",date:"Jan 2025",type:"Profile",  reach:r(62000,20000,mul),  sentiment:"positive",topic:"Attorney Profile"},
        {outlet:"Personal Injury News",date:"Mar 2025",type:"Mention",reach:r(48000,15000,mul),  sentiment:"neutral", topic:"Industry"},
      ],
      sentimentTopics: SENTIMENT_TOPICS.map(t=>({ topic:t, pos:rP(40,75), neu:rP(14,26), mentions:r(18,60,mul) })).map(d=>({...d,neg:100-d.pos-d.neu})),
    },
  };
}

const BRANDS_DEF=[{name:"Postman Law",color:"#7FB1B1",mul:1},{name:"Wettermark Keith",color:"#C4A87A",mul:1.4},{name:"Keller Postman",color:"#8B9DC3",mul:1.2},{name:"Lerner & Rowe",color:"#B07D6A",mul:0.75}];
const DEFAULT_BRANDS = BRANDS_DEF.map(b=>seedBrand(b.name,b.color,b.mul));

// ─── Filtering hook ──────────────────────────────────────────────────────────
function useFilteredData(brand, dateRange) {
  return useMemo(() => {
    const { granularity, monthStart, monthEnd, weekStart, weekEnd } = dateRange;
    function filterArr(arr) {
      if (!arr || !arr.length) return arr;
      if (granularity === "weekly") {
        const start = weekStart ?? 0;
        const end   = weekEnd ?? arr.length - 1;
        return arr.filter(d => d.monthIdx !== undefined
          ? ALL_WEEKS.indexOf(ALL_WEEKS.find(w=>w.label===d.label)) >= start &&
            ALL_WEEKS.indexOf(ALL_WEEKS.find(w=>w.label===d.label)) <= end
          : true
        ).slice(start, end + 1);
      } else {
        const ms = monthStart ?? 0, me = monthEnd ?? 8;
        return arr.filter(d => {
          if (d.month) {
            const idx = ALL_MONTHS.indexOf(d.month);
            return idx >= ms && idx <= me;
          }
          return true;
        });
      }
    }
    return filterArr;
  }, [dateRange]);
}

// ─── Utilities ────────────────────────────────────────────────────────────────
const fmt  = n=>n>=1000000?`${(n/1000000).toFixed(1)}M`:n>=1000?`${(n/1000).toFixed(1)}k`:String(n||0);
const fmtD = n=>`$${fmt(n)}`;
const pct  = n=>`${n}%`;
const deltaArr = (arr,key)=>{ if(!arr||arr.length<2)return 0;const l=arr[arr.length-1][key]||0,p=arr[arr.length-2][key]||1;return Math.round(((l-p)/p)*100); };

// ─── Design atoms ─────────────────────────────────────────────────────────────
function Pill({v}){const up=v>=0;return <span style={{fontSize:10,fontFamily:"'DM Mono',monospace",padding:"2px 6px",borderRadius:3,background:up?"rgba(0,0,0,0.09)":"rgba(180,100,80,0.13)",color:up?"#7FB1B1":"#C07060"}}>{up?"↑":"↓"} {Math.abs(v)}%</span>;}
function Tag({label,color}){return <span style={{fontSize:9,fontFamily:"'Outfit',sans-serif",fontWeight:700,letterSpacing:"0.1em",textTransform:"uppercase",padding:"2px 7px",borderRadius:3,background:`${color}20`,color,whiteSpace:"nowrap"}}>{label}</span>;}
function Chk({val,yes="#7FB1B1",no="rgba(26,26,46,0.22)"}){return <span style={{fontSize:13,color:val?yes:no}}>{val?"✓":"–"}</span>;}
function ScoreBar({val,max=100,color}){return(<div style={{display:"flex",alignItems:"center",gap:7}}><div style={{width:56,height:4,background:"rgba(0,0,0,0.07)",borderRadius:2,overflow:"hidden"}}><div style={{width:`${Math.round((val/max)*100)}%`,height:"100%",background:color,borderRadius:2}}/></div><span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.55)"}}>{val}%</span></div>);}
function KpiCard({label,value,sub,delta:d,accent,alert}){return(<div style={{...CARD,flex:1,minWidth:115,position:"relative",overflow:"hidden",borderColor:alert?"rgba(192,112,96,0.22)":"rgba(0,0,0,0.08)"}}><div style={{position:"absolute",top:0,left:0,width:3,bottom:0,background:accent,borderRadius:"10px 0 0 10px",opacity:0.75}}/><div style={{paddingLeft:8}}><div style={LBL}>{label}</div><div style={{fontSize:22,fontFamily:"'Cormorant Garamond',serif",color:A.cream,lineHeight:1,fontWeight:500}}>{value}</div>{sub&&<div style={{fontSize:10,color:"rgba(26,26,46,0.38)",marginTop:4,fontFamily:"'DM Mono',monospace"}}>{sub}</div>}{d!==undefined&&<div style={{marginTop:7}}><Pill v={d}/></div>}</div></div>);}
function ST({children,source}){return(<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}><div style={{fontSize:10,fontFamily:"'Outfit',sans-serif",fontWeight:600,letterSpacing:"0.13em",textTransform:"uppercase",color:"rgba(26,26,46,0.38)"}}>{children}</div>{source&&<span style={{fontSize:9,fontFamily:"'DM Mono',monospace",color:"rgba(26,26,46,0.22)"}}>{source}</span>}</div>);}
function CT({active,payload,label}){if(!active||!payload?.length)return null;return(<div style={{background:"#FFFFFF",border:"1px solid rgba(127,177,177,0.17)",borderRadius:8,padding:"10px 14px",fontFamily:"'DM Mono',monospace",fontSize:11}}><div style={{color:"rgba(26,26,46,0.5)",marginBottom:6}}>{label}</div>{payload.map(p=>(<div key={p.dataKey} style={{display:"flex",gap:12,justifyContent:"space-between",marginBottom:3}}><span style={{color:p.color}}>{p.name}</span><span style={{color:A.cream}}>{typeof p.value==="number"&&p.value>999?fmt(p.value):p.value}</span></div>))}</div>);}
function Tbl({headers,rows,compact}){return(<table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{borderBottom:"1px solid rgba(127,177,177,0.09)"}}>{headers.map(h=><th key={h} style={{textAlign:"left",padding:compact?"5px 8px":"7px 10px",...LBL,marginBottom:0}}>{h}</th>)}</tr></thead><tbody>{rows.map((row,i)=>(<tr key={i} style={{borderBottom:"1px solid rgba(127,177,177,0.05)"}}>{row.map((cell,j)=><td key={j} style={{padding:compact?"7px 8px":"9px 10px"}}>{cell}</td>)}</tr>))}</tbody></table>);}
function RankChip({rank}){const c=rank<=5?"#7FB1B1":rank<=10?"#C4A87A":"rgba(26,26,46,0.58)";return <span style={{fontFamily:"'DM Mono',monospace",fontSize:13,color:c,fontWeight:500}}>#{rank}</span>;}
function RankArrow({d}){if(!d)return <span style={{color:"rgba(26,26,46,0.25)",fontSize:11}}>–</span>;return <span style={{fontSize:11,color:d>0?"#7FB1B1":"#C07060",fontFamily:"'DM Mono',monospace"}}>{d>0?"▲":"▼"}{Math.abs(d)}</span>;}
function DiffBar({val}){const c=val>=70?"#C07060":val>=50?"#C4A87A":"#7FB1B1";return(<div style={{display:"flex",alignItems:"center",gap:7}}><div style={{width:44,height:4,background:"rgba(0,0,0,0.07)",borderRadius:2,overflow:"hidden"}}><div style={{width:`${Math.min(val,100)}%`,height:"100%",background:c,borderRadius:2}}/></div><span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.52)"}}>{val}</span></div>);}

function SentimentBar({pos,neu,neg}){return(<div style={{display:"flex",height:8,borderRadius:4,overflow:"hidden",gap:1}}>
  <div style={{flex:pos,background:"#7FB1B1"}}/>
  <div style={{flex:neu,background:"rgba(196,168,122,0.6)"}}/>
  <div style={{flex:neg,background:"rgba(192,112,96,0.7)"}}/>
</div>);}

// ─── Date range picker ────────────────────────────────────────────────────────
function DateRangePicker({ dateRange, setDateRange, ac }) {
  const { granularity, monthStart, monthEnd, weekStart, weekEnd } = dateRange;

  const btnStyle = (active) => ({
    padding:"4px 12px", borderRadius:4, border:"1px solid",
    borderColor: active ? ac : "rgba(0,0,0,0.08)",
    background:  active ? `${ac}1A` : "transparent",
    color:       active ? ac : "rgba(26,26,46,0.4)",
    fontFamily:"'Outfit',sans-serif", fontSize:10, fontWeight:600,
    letterSpacing:"0.06em", cursor:"pointer", whiteSpace:"nowrap",
  });

  const selStyle = {
    background:"rgba(0,0,0,0.04)", border:"1px solid rgba(127,177,177,0.13)",
    borderRadius:5, color:"rgba(26,26,46,0.75)", fontFamily:"'DM Mono',monospace",
    fontSize:10, padding:"4px 8px", cursor:"pointer",
    appearance:"none", WebkitAppearance:"none",
  };

  return (
    <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",background:"rgba(0,0,0,0.02)",border:"1px solid rgba(127,177,177,0.09)",borderRadius:8,padding:"8px 14px"}}>
      <span style={{...LBL,marginBottom:0,marginRight:2}}>Period:</span>
      <button style={btnStyle(granularity==="monthly")} onClick={()=>setDateRange(d=>({...d,granularity:"monthly"}))}>Monthly</button>
      <button style={btnStyle(granularity==="weekly")}  onClick={()=>setDateRange(d=>({...d,granularity:"weekly"}))}>Weekly</button>
      <div style={{width:1,height:16,background:"rgba(0,0,0,0.1)",margin:"0 4px"}}/>
      {granularity==="monthly" ? (<>
        <span style={{...LBL,marginBottom:0}}>From</span>
        <select style={selStyle} value={monthStart??0} onChange={e=>setDateRange(d=>({...d,monthStart:+e.target.value}))}>
          {ALL_MONTHS.map((m,i)=><option key={m} value={i}>{m}</option>)}
        </select>
        <span style={{...LBL,marginBottom:0}}>To</span>
        <select style={selStyle} value={monthEnd??8} onChange={e=>setDateRange(d=>({...d,monthEnd:+e.target.value}))}>
          {ALL_MONTHS.map((m,i)=><option key={m} value={i}>{m}</option>)}
        </select>
      </>) : (<>
        <span style={{...LBL,marginBottom:0}}>From</span>
        <select style={selStyle} value={weekStart??0} onChange={e=>setDateRange(d=>({...d,weekStart:+e.target.value}))}>
          {ALL_WEEKS.map((w,i)=><option key={w.label} value={i}>{w.label}</option>)}
        </select>
        <span style={{...LBL,marginBottom:0}}>To</span>
        <select style={selStyle} value={weekEnd??35} onChange={e=>setDateRange(d=>({...d,weekEnd:+e.target.value}))}>
          {ALL_WEEKS.map((w,i)=><option key={w.label} value={i}>{w.label}</option>)}
        </select>
      </>)}
      <button style={{...btnStyle(false),marginLeft:4,color:"rgba(26,26,46,0.55)"}} onClick={()=>setDateRange({granularity:"monthly",monthStart:0,monthEnd:8,weekStart:0,weekEnd:35})}>Reset</button>
    </div>
  );
}

// ─── Shared trend selector ────────────────────────────────────────────────────
function trendData(brand_data_field_monthly, brand_data_field_weekly, dateRange) {
  const isWeekly = dateRange.granularity === "weekly";
  const raw = isWeekly ? brand_data_field_weekly : brand_data_field_monthly;
  if (!raw) return [];
  if (isWeekly) {
    const s = dateRange.weekStart ?? 0;
    const e = dateRange.weekEnd ?? 35;
    return raw.slice(s, e + 1).map(d => ({ ...d, month: d.label }));
  } else {
    const ms = dateRange.monthStart ?? 0;
    const me = dateRange.monthEnd ?? 8;
    return raw.filter(d => ALL_MONTHS.indexOf(d.month) >= ms && ALL_MONTHS.indexOf(d.month) <= me);
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  OVERVIEW
// ════════════════════════════════════════════════════════════════════════════
function OverviewTab({brand, dateRange}) {
  const {seo,social,email,events,aiSearch,intakes,accentColor:ac}=brand;
  const st = (mo,wk) => trendData(mo, wk, dateRange);
  const seoT   = st(seo.monthly, seo.weekly);
  const socT   = st(social.monthly, social.weekly);
  const emailT = st(email.monthly, email.weekly);
  const evtT   = st(events.monthly, events.weekly);
  const aiT    = st(aiSearch.monthly, aiSearch.weekly);
  const inT    = st(intakes.monthly, intakes.weekly);

  const convData = seoT.map((d,i) => ({
    month: d.month,
    seo:    d.conversions||0,
    social: (socT[i]||{}).conversions||0,
    email:  (emailT[i]||{}).conversions||0,
    events: (evtT[i]||{}).leads||0,
  })).map(d=>({...d,total:d.seo+d.social+d.email+d.events}));
  const last = convData[convData.length-1]||{};

  return(
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
        <KpiCard label="Total Conversions"    value={last.total||0}                    delta={deltaArr(convData,"total")} accent={ac}/>
        <KpiCard label="Organic Sessions"     value={fmt((seoT[seoT.length-1]||{}).sessions||0)} delta={deltaArr(seoT,"sessions")} accent={ac}/>
        <KpiCard label="Social Reach"         value={fmt((socT[socT.length-1]||{}).reach||0)}    delta={deltaArr(socT,"reach")} accent={ac}/>
        <KpiCard label="Total Intakes"        value={(inT[inT.length-1]||{}).total||0}  delta={deltaArr(inT,"total")} accent={ac} sub="forms + calls"/>
        <KpiCard label="AI Overview Presence" value={pct(aiSearch.overviewPresencePct)} accent="#A89BC4" alert/>
        <KpiCard label="Clicks Lost to AI"    value={fmt(aiSearch.clicksLostMonthly)}   accent="#C07060" alert/>
        <KpiCard label="Brand Cited in AI"    value={pct(aiSearch.brandCitedPct)}        accent={ac}/>
        <KpiCard label="Press Reach"          value={fmt(events.totalPressReach)}  sub={`${events.totalPressHits} placements`} accent={ac}/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"3fr 2fr",gap:16}}>
        <div style={CARD}>
          <ST source="GA4 · GSC · SEMrush">Organic Conversions by Channel</ST>
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={convData}>
              <defs>{[[ac,"oa"],["#C4A87A","ob"],["#8B9DC3","oc"],["#B07D6A","od"]].map(([c,id])=>(<linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={c} stopOpacity={0.22}/><stop offset="95%" stopColor={c} stopOpacity={0}/></linearGradient>))}</defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/>
              <XAxis dataKey="month" {...AX} interval="preserveStartEnd"/>
              <YAxis {...AX}/><Tooltip content={<CT/>}/>
              <Legend wrapperStyle={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)"}}/>
              <Area type="monotone" dataKey="seo"    name="SEO"    stroke={ac}      fill="url(#oa)" strokeWidth={2} dot={false}/>
              <Area type="monotone" dataKey="social" name="Social" stroke="#C4A87A" fill="url(#ob)" strokeWidth={2} dot={false}/>
              <Area type="monotone" dataKey="email"  name="Email"  stroke="#8B9DC3" fill="url(#oc)" strokeWidth={2} dot={false}/>
              <Area type="monotone" dataKey="events" name="Events" stroke="#B07D6A" fill="url(#od)" strokeWidth={2} dot={false}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div style={CARD}>
          <ST source="SEMrush AI · GSC">Organic vs AI-Lost Clicks</ST>
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={aiT}>
              <defs>
                <linearGradient id="ai1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={ac} stopOpacity={0.2}/><stop offset="95%" stopColor={ac} stopOpacity={0}/></linearGradient>
                <linearGradient id="ai2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#C07060" stopOpacity={0.2}/><stop offset="95%" stopColor="#C07060" stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/>
              <XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/>
              <Area type="monotone" dataKey="organicClicks" name="Organic Clicks" stroke={ac}      fill="url(#ai1)" strokeWidth={2} dot={false}/>
              <Area type="monotone" dataKey="clicksLost"    name="Lost to AI"     stroke="#C07060" fill="url(#ai2)" strokeWidth={2} dot={false} strokeDasharray="5 3"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10}}>
        {[
          {label:"SEO",    c:ac,        stats:[`${fmt((seoT[seoT.length-1]||{}).sessions||0)} sessions`,`#${seo.rankAvg} avg rank`,`${fmt(seo.keywords)} keywords`]},
          {label:"AI",     c:"#A89BC4", stats:[`${aiSearch.overviewPresencePct}% AI Overview`,`${aiSearch.brandCitedPct}% brand cited`,`${fmt(aiSearch.clicksLostMonthly)} clicks lost`]},
          {label:"Social", c:"#C4A87A", stats:[`${fmt((socT[socT.length-1]||{}).reach||0)} reach`,`${social.engRate}% eng rate`,`${fmt(social.followers)} followers`]},
          {label:"Email",  c:"#8B9DC3", stats:[`${fmt(email.subscribers)} subscribers`,`${email.openRate}% open rate`,`${email.conversions} conversions`]},
          {label:"Intakes",c:"#B07D6A", stats:[`${intakes.totalIntakes} total intakes`,`${intakes.formFills} form fills`,`${intakes.convRate}% conv rate`]},
        ].map(ch=>(<div key={ch.label} style={{...CARD,borderTop:`2px solid ${ch.c}`,paddingTop:14}}><div style={{fontSize:11,color:ch.c,fontFamily:"'Outfit',sans-serif",fontWeight:700,marginBottom:10,letterSpacing:"0.06em"}}>{ch.label}</div>{ch.stats.map(s=><div key={s} style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.52)",marginBottom:5}}>{s}</div>)}</div>))}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  BRAND PARTNERSHIPS
// ════════════════════════════════════════════════════════════════════════════
const PARTNER_COLORS = { iHeart:"#E8654A", Audacy:"#4A8FE8", Direct:"#7FB1B1" };

function PartnershipsTab({brand, dateRange}) {
  const {partnerships:p, accentColor:ac} = brand;
  const [activePart, setActivePart] = useState(null);
  const st = (mo,wk) => trendData(mo, wk, dateRange);
  const trend = st(p.monthly, p.weekly);

  const selectedPartner = activePart ? p.partners.find(x=>x.name===activePart) : null;

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      {/* Top KPIs */}
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
        <KpiCard label="Total Partnership Spend" value={fmtD(p.totalSpend)}  accent={ac}/>
        <KpiCard label="Total Reach"             value={fmt(p.totalReach)}   delta={deltaArr(trend,"iheart_reach")} accent={ac}/>
        <KpiCard label="Leads Generated"         value={p.totalLeads}        delta={deltaArr(trend,"leads")} accent={ac}/>
        <KpiCard label="New Sign-Ups"            value={p.totalSignups}      delta={deltaArr(trend,"signups")} accent={ac}/>
        <KpiCard label="Avg CPL"                 value={`$${Math.round(p.totalSpend/(p.totalLeads||1))}`} sub="all partners" accent={ac}/>
      </div>

      {/* Reach trend by partner */}
      <div style={CARD}>
        <ST source="iHeart · Audacy · Direct">Reach by Partner — Monthly Trend</ST>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={trend}>
            <defs>
              {[["#E8654A","ih"],["#4A8FE8","au"],[ac,"di"]].map(([c,id])=>(<linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={c} stopOpacity={0.18}/><stop offset="95%" stopColor={c} stopOpacity={0}/></linearGradient>))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/>
            <XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/>
            <Legend wrapperStyle={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)"}}/>
            <Area type="monotone" dataKey="iheart_reach" name="iHeart"       stroke="#E8654A" fill="url(#ih)" strokeWidth={2} dot={false}/>
            <Area type="monotone" dataKey="audacy_reach" name="Audacy"       stroke="#4A8FE8" fill="url(#au)" strokeWidth={2} dot={false}/>
            <Area type="monotone" dataKey="direct_reach" name="Direct"       stroke={ac}      fill="url(#di)" strokeWidth={2} dot={false}/>
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Partner comparison cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
        {p.partners.map(partner => {
          const tc = PARTNER_COLORS[partner.type]||ac;
          const isActive = activePart===partner.name;
          return (
            <div key={partner.name} onClick={()=>setActivePart(isActive?null:partner.name)}
              style={{...CARD,borderColor:isActive?tc:"rgba(0,0,0,0.08)",cursor:"pointer",borderTop:`2px solid ${tc}`,transition:"all 0.15s"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
                <div style={{fontFamily:"'Outfit',sans-serif",fontSize:14,fontWeight:700,color:A.cream}}>{partner.name}</div>
                <Tag label={partner.type} color={tc}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12}}>
                {[["Spend",fmtD(partner.spend)],["Reach",fmt(partner.reach)],["Leads",partner.leads],["CPL",`$${partner.cpl}`]].map(([l,v])=>(
                  <div key={l}><div style={LBL}>{l}</div><div style={{fontFamily:"'DM Mono',monospace",fontSize:13,color:tc}}>{v}</div></div>
                ))}
              </div>
              <div style={{marginBottom:8}}>
                <div style={{...LBL,marginBottom:4}}>Sentiment</div>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:13,color:tc}}>{partner.sentiment.toFixed(1)}</span>
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.4)"}}>/ 5.0</span>
                </div>
              </div>
              <div>
                <div style={{...LBL,marginBottom:4}}>Share of Voice</div>
                <ScoreBar val={partner.sov} color={tc}/>
              </div>
              {isActive && <div style={{marginTop:8,fontSize:10,fontFamily:"'DM Mono',monospace",color:tc,letterSpacing:"0.06em"}}>▼ Campaigns below</div>}
            </div>
          );
        })}
      </div>

      {/* Drill-down campaigns for selected partner */}
      {selectedPartner && (
        <div style={{...CARD,borderColor:`${PARTNER_COLORS[selectedPartner.type]||ac}30`}}>
          <ST source={selectedPartner.name}>{selectedPartner.name} — Campaign Breakdown</ST>
          <Tbl compact
            headers={["Campaign","Spend","Reach","Leads","Sign-Ups","CPL (est.)","Status"]}
            rows={selectedPartner.campaigns.map(c => {
              const cpl = c.leads ? Math.round(c.spend/c.leads) : "—";
              const tc = PARTNER_COLORS[selectedPartner.type]||ac;
              return [
                <span style={{fontFamily:"'Outfit',sans-serif",fontSize:12,color:A.cream,fontWeight:500}}>{c.name}</span>,
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.65)"}}>{fmtD(c.spend)}</span>,
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.65)"}}>{fmt(c.reach)}</span>,
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:tc}}>{c.leads}</span>,
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#C4A87A"}}>{c.signups}</span>,
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.62)"}}>{cpl==="—"?"—":`$${cpl}`}</span>,
                <Tag label={c.status} color={c.status==="completed"?"#7FB1B1":c.status==="active"?"#C4A87A":"#8B9DC3"}/>,
              ];
            })}
          />
        </div>
      )}

      {/* Side-by-side comparison table */}
      <div style={CARD}>
        <ST>Partner Performance Comparison</ST>
        <Tbl
          headers={["Partner","Type","Total Spend","Total Reach","Leads","Sign-Ups","CPL","Sentiment","SOV"]}
          rows={p.partners.map(partner=>{
            const tc=PARTNER_COLORS[partner.type]||ac;
            return [
              <span style={{fontFamily:"'Outfit',sans-serif",fontSize:13,fontWeight:600,color:A.cream}}>{partner.name}</span>,
              <Tag label={partner.type} color={tc}/>,
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.65)"}}>{fmtD(partner.spend)}</span>,
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.65)"}}>{fmt(partner.reach)}</span>,
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:tc}}>{partner.leads}</span>,
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#C4A87A"}}>{partner.signups}</span>,
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.62)"}}>{`$${partner.cpl}`}</span>,
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:tc}}>{partner.sentiment.toFixed(1)}/5</span>,
              <ScoreBar val={partner.sov} color={tc}/>,
            ];
          })}
        />
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  EVENTS (with market breakdown + social listening sub-tabs)
// ════════════════════════════════════════════════════════════════════════════
const SC={completed:"#7FB1B1",active:"#C4A87A",planned:"#8B9DC3"};
const TC={"Conference":"#7FB1B1","Media Buy":"#C4A87A","OOH":"#B07D6A","Sponsorship":"#8B9DC3","PR":"#A89BC4"};

function EventsTab({brand, dateRange}) {
  const {events, accentColor:ac} = brand;
  const [subTab, setSubTab] = useState("overview");
  const [filter, setFilter] = useState("all");
  const [market, setMarket] = useState("all");
  const subTabs = [{id:"overview",label:"Overview"},{id:"markets",label:"By Market"},{id:"listening",label:"Social Listening"}];
  const st = (mo,wk) => trendData(mo, wk, dateRange);
  const trend = st(events.monthly, events.weekly);
  const filtered = filter==="all" ? events.items : events.items.filter(e=>e.status===filter);

  const marketKeys = Object.keys(events.byMarket||{});
  const selectedMarketData = market==="all" ? null : (events.marketListening||{})[market];
  const mktList = (brand.seo.markets||[]).filter(m=>m.key!=="all");

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",gap:2,borderBottom:"1px solid rgba(127,177,177,0.07)",marginBottom:4}}>
        {subTabs.map(t=>(<button key={t.id} onClick={()=>setSubTab(t.id)} style={{padding:"7px 15px",background:"none",border:"none",cursor:"pointer",fontFamily:"'Outfit',sans-serif",fontSize:11,fontWeight:600,letterSpacing:"0.04em",color:subTab===t.id?ac:"rgba(26,26,46,0.38)",borderBottom:`2px solid ${subTab===t.id?ac:"transparent"}`,marginBottom:-1,transition:"all 0.13s"}}>{t.label}</button>))}
      </div>

      {subTab==="overview" && (<>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <KpiCard label="Events / Campaigns"  value={events.totalEvents}             sub="this fiscal year" accent={ac}/>
          <KpiCard label="Total Spend"         value={fmtD(events.totalSpend)}                               accent={ac}/>
          <KpiCard label="Leads"               value={events.totalLeads}              delta={deltaArr(trend,"leads")} accent={ac}/>
          <KpiCard label="New Sign-Ups"        value={events.totalSignups}            delta={deltaArr(trend,"signups")} accent={ac}/>
          <KpiCard label="Impressions"         value={fmt(events.totalImpressions)}   delta={deltaArr(trend,"impressions")} accent={ac}/>
          <KpiCard label="Press Reach"         value={fmt(events.totalPressReach)}    sub={`${events.totalPressHits} placements`} accent={ac}/>
          <KpiCard label="Cost per Lead"       value={`$${Math.round(events.totalSpend/(events.totalLeads||1))}`} accent={ac}/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr",gap:16}}>
          <div style={CARD}>
            <ST>Leads, Sign-Ups & Press Reach</ST>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="e1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={ac} stopOpacity={0.2}/><stop offset="95%" stopColor={ac} stopOpacity={0}/></linearGradient>
                  <linearGradient id="e2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#C4A87A" stopOpacity={0.15}/><stop offset="95%" stopColor="#C4A87A" stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/>
                <XAxis dataKey="month" {...AX} interval="preserveStartEnd"/>
                <YAxis yAxisId="l" {...AX}/><YAxis yAxisId="r" orientation="right" {...AX}/>
                <Tooltip content={<CT/>}/>
                <Area yAxisId="l" type="monotone" dataKey="leads"      name="Leads"      stroke={ac}      fill="url(#e1)" strokeWidth={2} dot={false}/>
                <Area yAxisId="l" type="monotone" dataKey="signups"    name="Sign-Ups"   stroke="#C4A87A" fill="url(#e2)" strokeWidth={2} dot={false}/>
                <Line yAxisId="r" type="monotone" dataKey="pressReach" name="Press Reach" stroke="#8B9DC3" strokeWidth={2} dot={false} strokeDasharray="5 3"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div style={CARD}><ST>Impressions</ST><ResponsiveContainer width="100%" height={200}><BarChart data={trend} barSize={10}><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Bar dataKey="impressions" name="Impressions" fill={ac} opacity={0.6} radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></div>
          <div style={CARD}><ST>Spend</ST><ResponsiveContainer width="100%" height={200}><BarChart data={trend} barSize={10}><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Bar dataKey="spend" name="Spend" fill="#C4A87A" opacity={0.6} radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></div>
        </div>
        <div style={{display:"flex",gap:6,alignItems:"center"}}>
          <span style={{...LBL,marginBottom:0,marginRight:4}}>Filter:</span>
          {["all","completed","active","planned"].map(f=>(<button key={f} onClick={()=>setFilter(f)} style={{padding:"4px 12px",borderRadius:4,border:"1px solid",borderColor:filter===f?ac:"rgba(0,0,0,0.08)",background:filter===f?`${ac}1A`:"transparent",color:filter===f?ac:"rgba(26,26,46,0.38)",fontFamily:"'Outfit',sans-serif",fontSize:10,fontWeight:600,letterSpacing:"0.06em",textTransform:"capitalize",cursor:"pointer"}}>{f}</button>))}
          <span style={{marginLeft:"auto",fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.25)"}}>{filtered.length} items</span>
        </div>
        <div style={CARD}><ST>Events & Campaigns</ST><div style={{overflowX:"auto"}}><Tbl compact headers={["Name","Date","Type","Spend","Leads","Sign-Ups","Impressions","Press Reach","Hits","Status"]} rows={filtered.map(row=>[<span style={{fontFamily:"'Outfit',sans-serif",fontSize:12,color:A.cream,fontWeight:500,whiteSpace:"nowrap"}}>{row.name}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)",whiteSpace:"nowrap"}}>{row.date}</span>,<Tag label={row.type} color={TC[row.type]||ac}/>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.65)"}}>{fmtD(row.spend)}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:ac}}>{row.leads||"—"}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#C4A87A"}}>{row.signups||"—"}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.58)"}}>{row.impressions?fmt(row.impressions):"—"}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"#8B9DC3"}}>{row.pressReach?fmt(row.pressReach):"—"}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.52)"}}>{row.pressHits||"—"}</span>,<Tag label={row.status} color={SC[row.status]}/>])}/></div></div>
      </>)}

      {subTab==="markets" && (<>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:12}}>
          {Object.values(events.byMarket||{}).map(m=>(
            <div key={m.market} style={{...CARD,borderTop:`2px solid ${ac}`}}>
              <div style={{fontFamily:"'Outfit',sans-serif",fontSize:12,fontWeight:700,color:A.cream,marginBottom:12}}>{m.market}</div>
              {[["Events",m.events],["Spend",fmtD(m.spend)],["Leads",m.leads],["Sign-Ups",m.signups],["Impressions",fmt(m.impressions)]].map(([l,v])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                  <span style={{...LBL,marginBottom:0,fontSize:9}}>{l}</span>
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:ac}}>{v}</span>
                </div>
              ))}
              <div style={{marginTop:10}}>
                <div style={{...LBL,marginBottom:6}}>Sentiment</div>
                <SentimentBar pos={m.sentimentPos} neu={100-m.sentimentPos-10} neg={10}/>
                <div style={{display:"flex",gap:8,marginTop:5}}>
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:"#7FB1B1"}}>{m.sentimentPos}% pos</span>
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:"rgba(26,26,46,0.42)"}}>{m.mentions} mentions</span>
                </div>
              </div>
              <div style={{marginTop:8,fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.48)"}}>🏆 {m.topEvent}</div>
            </div>
          ))}
        </div>
        <div style={CARD}>
          <ST>Market Event Spend Comparison</ST>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={Object.values(events.byMarket||{}).map(m=>({name:m.market.split(",")[0],spend:m.spend,leads:m.leads,signups:m.signups}))} barSize={14}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/>
              <XAxis dataKey="name" {...AX}/><YAxis {...AX}/><Tooltip content={<CT/>}/>
              <Legend wrapperStyle={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)"}}/>
              <Bar dataKey="spend"   name="Spend ($)" fill={ac}       opacity={0.7} radius={[3,3,0,0]}/>
              <Bar dataKey="leads"   name="Leads"     fill="#C4A87A"  opacity={0.7} radius={[3,3,0,0]}/>
              <Bar dataKey="signups" name="Sign-Ups"  fill="#8B9DC3"  opacity={0.7} radius={[3,3,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </>)}

      {subTab==="listening" && (<>
        <div style={{display:"flex",gap:6,marginBottom:4,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{...LBL,marginBottom:0,marginRight:4}}>Market:</span>
          <button onClick={()=>setMarket("all")} style={{padding:"4px 11px",borderRadius:4,border:"1px solid",borderColor:market==="all"?ac:"rgba(0,0,0,0.08)",background:market==="all"?`${ac}1A`:"transparent",color:market==="all"?ac:"rgba(26,26,46,0.4)",fontFamily:"'Outfit',sans-serif",fontSize:10,fontWeight:600,cursor:"pointer"}}>All Markets</button>
          {mktList.map(m=>(<button key={m.key} onClick={()=>setMarket(m.key)} style={{padding:"4px 11px",borderRadius:4,border:"1px solid",borderColor:market===m.key?ac:"rgba(0,0,0,0.08)",background:market===m.key?`${ac}1A`:"transparent",color:market===m.key?ac:"rgba(26,26,46,0.4)",fontFamily:"'Outfit',sans-serif",fontSize:10,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}>{m.label}</button>))}
        </div>

        {market==="all" ? (
          <>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:10}}>
              {mktList.map(m=>{
                const ml=(events.marketListening||{})[m.key];
                if (!ml) return null;
                return (<div key={m.key} style={{...CARD}}>
                  <div style={{fontFamily:"'Outfit',sans-serif",fontSize:11,fontWeight:700,color:A.cream,marginBottom:10}}>{m.label}</div>
                  <div style={{fontFamily:"'DM Mono',monospace",fontSize:20,color:ac,marginBottom:6}}>{ml.totalMentions}</div>
                  <div style={{...LBL,marginBottom:6}}>mentions</div>
                  <SentimentBar pos={ml.sentimentPos} neu={ml.sentimentNeu} neg={100-ml.sentimentPos-ml.sentimentNeu}/>
                  <div style={{display:"flex",gap:8,marginTop:5}}>
                    <span style={{fontSize:9,fontFamily:"'DM Mono',monospace",color:"#7FB1B1"}}>{ml.sentimentPos}%</span>
                    <span style={{fontSize:9,fontFamily:"'DM Mono',monospace",color:"rgba(26,26,46,0.42)"}}>{ml.sentimentScore.toFixed(1)}/5</span>
                  </div>
                  <div style={{marginTop:8}}><ScoreBar val={ml.shareOfVoice} color={ac}/></div>
                  <div style={{...LBL,marginBottom:0,marginTop:4}}>share of voice</div>
                </div>);
              })}
            </div>
          </>
        ) : selectedMarketData ? (
          <>
            <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
              <KpiCard label="Total Mentions"    value={selectedMarketData.totalMentions} delta={deltaArr(selectedMarketData.weeklyMentions,"mentions")} accent={ac}/>
              <KpiCard label="Sentiment Score"   value={`${selectedMarketData.sentimentScore.toFixed(1)}/5`} accent={ac}/>
              <KpiCard label="Positive"          value={pct(selectedMarketData.sentimentPos)} accent="#7FB1B1"/>
              <KpiCard label="Negative"          value={pct(100-selectedMarketData.sentimentPos-selectedMarketData.sentimentNeu)} accent="#C07060"/>
              <KpiCard label="Share of Voice"    value={pct(selectedMarketData.shareOfVoice)} accent={ac}/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16}}>
              <div style={CARD}>
                <ST>Mention Volume & Sentiment Trend</ST>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={selectedMarketData.weeklyMentions.slice(
                    dateRange.granularity==="weekly"?(dateRange.weekStart||0):0,
                    dateRange.granularity==="weekly"?(dateRange.weekEnd||35)+1:undefined
                  )}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/>
                    <XAxis dataKey="label" {...AX} interval="preserveStartEnd"/>
                    <YAxis yAxisId="l" {...AX}/><YAxis yAxisId="r" orientation="right" {...AX}/>
                    <Tooltip content={<CT/>}/>
                    <Line yAxisId="l" type="monotone" dataKey="mentions"  name="Mentions"  stroke={ac}      strokeWidth={2} dot={false}/>
                    <Line yAxisId="r" type="monotone" dataKey="sentiment" name="Sentiment" stroke="#C4A87A" strokeWidth={2} dot={false}/>
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div style={CARD}>
                <ST>By Platform</ST>
                {selectedMarketData.platforms.map(p=>(
                  <div key={p.platform} style={{marginBottom:10}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                      <span style={{fontFamily:"'Outfit',sans-serif",fontSize:11,fontWeight:600,color:A.cream}}>{p.platform}</span>
                      <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:ac}}>{p.mentions}</span>
                    </div>
                    <SentimentBar pos={p.sentimentPos} neu={20} neg={100-p.sentimentPos-20}/>
                  </div>
                ))}
              </div>
            </div>
            <div style={CARD}>
              <ST>Top Topics & Keywords</ST>
              <Tbl compact headers={["Topic","Mentions","Sentiment","Top Platform"]}
                rows={selectedMarketData.topTopics.map(t=>[
                  <span style={{fontFamily:"'Outfit',sans-serif",fontSize:12,color:A.cream}}>{t.topic}</span>,
                  <span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:ac}}>{t.mentions}</span>,
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:t.sentiment>=4?"#7FB1B1":t.sentiment>=3?"#C4A87A":"#C07060"}}>{t.sentiment.toFixed(1)}/5</span>
                  </div>,
                  <Tag label={t.platform} color={ac}/>,
                ])}
              />
            </div>
          </>
        ) : <div style={{...CARD,textAlign:"center",color:"rgba(26,26,46,0.42)",fontFamily:"'DM Mono',monospace",fontSize:11,padding:40}}>No listening data for this market</div>}
      </>)}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  BRAND PERFORMANCE
// ════════════════════════════════════════════════════════════════════════════
const PIE_COLORS = ["#7FB1B1","#C4A87A","#C07060"];

function BrandPerfTab({brand, dateRange}) {
  const {brandPerf:bp, accentColor:ac} = brand;
  const st = (mo,wk) => trendData(mo, wk, dateRange);
  const trend = st(bp.monthly, bp.weekly);

  const sentPie = [
    {name:"Positive", value:bp.sentimentPos},
    {name:"Neutral",  value:bp.sentimentNeu},
    {name:"Negative", value:bp.sentimentNeg},
  ];

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
        <KpiCard label="NPS Score"         value={bp.npsScore}                sub="net promoter score"      accent={ac}/>
        <KpiCard label="Positive Sentiment" value={pct(bp.sentimentPos)}      sub="of all brand mentions"   accent="#7FB1B1"/>
        <KpiCard label="Share of Voice"    value={pct(bp.shareOfVoice)}       delta={deltaArr(trend,"sov")} accent={ac}/>
        <KpiCard label="Brand Search Vol"  value={fmt(bp.brandSearchVol)}     delta={deltaArr(trend,"brandSearch")} accent={ac}/>
        <KpiCard label="PR Mentions"       value={bp.prMentions}              sub={`${fmt(bp.prReach)} total reach`} accent={ac}/>
        <KpiCard label="Social Mentions"   value={bp.socialMentions}          delta={deltaArr(trend,"socialMentions")} accent={ac}/>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16}}>
        <div style={CARD}>
          <ST source="SEMrush · Social · GSC">Brand Search Volume & Share of Voice Trend</ST>
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/>
              <XAxis dataKey="month" {...AX} interval="preserveStartEnd"/>
              <YAxis yAxisId="l" {...AX}/><YAxis yAxisId="r" orientation="right" {...AX}/>
              <Tooltip content={<CT/>}/>
              <Legend wrapperStyle={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)"}}/>
              <Line yAxisId="l" type="monotone" dataKey="brandSearch"    name="Brand Search Vol" stroke={ac}      strokeWidth={2} dot={false}/>
              <Line yAxisId="r" type="monotone" dataKey="sov"            name="Share of Voice %"  stroke="#C4A87A" strokeWidth={2} dot={false}/>
              <Line yAxisId="l" type="monotone" dataKey="socialMentions" name="Social Mentions"   stroke="#8B9DC3" strokeWidth={2} dot={false} strokeDasharray="4 3"/>
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div style={CARD}>
          <ST>Sentiment Breakdown</ST>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={sentPie} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={2}>
                {sentPie.map((entry,i)=><Cell key={i} fill={PIE_COLORS[i]}/>)}
              </Pie>
              <Tooltip formatter={(v)=>`${v}%`}/>
            </PieChart>
          </ResponsiveContainer>
          <div style={{display:"flex",gap:12,justifyContent:"center",marginTop:4}}>
            {sentPie.map((s,i)=>(<div key={s.name} style={{display:"flex",alignItems:"center",gap:5}}><div style={{width:8,height:8,borderRadius:"50%",background:PIE_COLORS[i]}}/><span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.58)"}}>{s.name} {s.value}%</span></div>))}
          </div>
        </div>
      </div>

      {/* Competitor SOV */}
      <div style={CARD}>
        <ST source="SEMrush">Share of Voice vs Competitors</ST>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart
            data={[{name:brand.name,sov:bp.shareOfVoice,sentiment:bp.sentimentPos,search:Math.round(bp.brandSearchVol/1000)}, ...bp.competitors.map(c=>({name:c.name.split(" ")[0]+" "+c.name.split(" ")[1],sov:c.sov,sentiment:Math.round(c.sentiment*20),search:Math.round(c.searchVol/1000)}))]}
            barSize={14} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" horizontal={false}/>
            <XAxis type="number" {...AX}/>
            <YAxis type="category" dataKey="name" {...AX} width={100}/>
            <Tooltip content={<CT/>}/>
            <Legend wrapperStyle={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)"}}/>
            <Bar dataKey="sov"       name="Share of Voice %"  fill={ac}      opacity={0.8} radius={[0,3,3,0]}/>
            <Bar dataKey="sentiment" name="Sentiment Score"   fill="#C4A87A" opacity={0.6} radius={[0,3,3,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Sentiment by topic */}
      <div style={CARD}>
        <ST>Sentiment by Topic</ST>
        {bp.sentimentTopics.map(t=>(
          <div key={t.topic} style={{marginBottom:12}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
              <span style={{fontFamily:"'Outfit',sans-serif",fontSize:12,color:A.cream,fontWeight:500}}>{t.topic}</span>
              <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.55)"}}>{t.mentions} mentions</span>
            </div>
            <SentimentBar pos={t.pos} neu={t.neu} neg={t.neg}/>
            <div style={{display:"flex",gap:12,marginTop:4}}>
              <span style={{fontSize:9,fontFamily:"'DM Mono',monospace",color:"#7FB1B1"}}>{t.pos}% positive</span>
              <span style={{fontSize:9,fontFamily:"'DM Mono',monospace",color:"rgba(196,168,122,0.7)"}}>{t.neu}% neutral</span>
              <span style={{fontSize:9,fontFamily:"'DM Mono',monospace",color:"#C07060"}}>{t.neg}% negative</span>
            </div>
          </div>
        ))}
      </div>

      {/* PR coverage */}
      <div style={CARD}>
        <ST source="Cision / PR Newswire">PR & Media Coverage</ST>
        <Tbl compact
          headers={["Outlet","Date","Type","Reach","Sentiment","Topic"]}
          rows={bp.prItems.map(item=>[
            <span style={{fontFamily:"'Outfit',sans-serif",fontSize:12,color:A.cream,fontWeight:500}}>{item.outlet}</span>,
            <span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)",whiteSpace:"nowrap"}}>{item.date}</span>,
            <Tag label={item.type} color={ac}/>,
            <span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.62)"}}>{fmt(item.reach)}</span>,
            <Tag label={item.sentiment} color={item.sentiment==="positive"?"#7FB1B1":item.sentiment==="neutral"?"#C4A87A":"#C07060"}/>,
            <span style={{fontFamily:"'Outfit',sans-serif",fontSize:11,color:"rgba(26,26,46,0.62)"}}>{item.topic}</span>,
          ])}
        />
        <div style={{marginTop:14,padding:"10px 12px",background:"rgba(0,0,0,0.025)",border:"1px solid rgba(127,177,177,0.08)",borderRadius:6}}>
          <div style={{fontSize:10,fontFamily:"'Outfit',sans-serif",fontWeight:700,letterSpacing:"0.1em",textTransform:"uppercase",color:ac,marginBottom:6}}>Upload Media List</div>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.58)",lineHeight:1.7}}>
            Drop a CSV with columns: outlet, date, type, reach, sentiment, topic → auto-imports to this table.<br/>
            Cision API connected for Postman Law & Keller Postman — live PR pickup data available.<br/>
            For other brands: upload via CSV or connect Cision account in ⚙ Connect panel.
          </div>
        </div>
      </div>

      {/* NPS + mention trend */}
      <div style={CARD}>
        <ST source="Internal surveys · Social">NPS & Mention Volume Trend</ST>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/>
            <XAxis dataKey="month" {...AX} interval="preserveStartEnd"/>
            <YAxis yAxisId="l" {...AX}/><YAxis yAxisId="r" orientation="right" {...AX}/>
            <Tooltip content={<CT/>}/>
            <Line yAxisId="l" type="monotone" dataKey="nps"      name="NPS Score"  stroke={ac}      strokeWidth={2} dot={false}/>
            <Line yAxisId="r" type="monotone" dataKey="mentions" name="PR Mentions" stroke="#C4A87A" strokeWidth={2} dot={false}/>
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  SEO, Social, Email, Intakes — same as before but date-aware
// ════════════════════════════════════════════════════════════════════════════
function SeoTab({brand, dateRange}) {
  const {seo,accentColor:ac}=brand;
  const [market,setMarket]=useState("all");
  const trend = trendData(seo.monthly, seo.weekly, dateRange);
  const kwData=(seo.keywordsByMarket||{})[market]||[];
  const isAll=market==="all";
  return(<div style={{display:"flex",flexDirection:"column",gap:16}}>
    <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
      <KpiCard label="Sessions"   value={fmt((trend[trend.length-1]||{}).sessions||0)} delta={deltaArr(trend,"sessions")} accent={ac}/>
      <KpiCard label="Avg. Position" value={`#${seo.rankAvg}`} accent={ac}/>
      <KpiCard label="Keywords"   value={fmt(seo.keywords)} accent={ac}/>
      <KpiCard label="Domain Auth" value={seo.domainAuthority} sub={`${fmt(seo.backlinks)} backlinks`} accent={ac}/>
      <KpiCard label="Conversions" value={(trend[trend.length-1]||{}).conversions||0} delta={deltaArr(trend,"conversions")} accent={ac}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"3fr 2fr",gap:16}}>
      <div style={CARD}><ST source="SEMrush + GA4">Sessions & Conversions</ST><ResponsiveContainer width="100%" height={200}><AreaChart data={trend}><defs><linearGradient id="s1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={ac} stopOpacity={0.22}/><stop offset="95%" stopColor={ac} stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Area type="monotone" dataKey="sessions" name="Sessions" stroke={ac} fill="url(#s1)" strokeWidth={2} dot={false}/><Line type="monotone" dataKey="conversions" name="Conversions" stroke="#C4A87A" strokeWidth={2} dot={false}/></AreaChart></ResponsiveContainer></div>
      <div style={CARD}><ST source="GSC">Clicks vs Impressions</ST><ResponsiveContainer width="100%" height={200}><BarChart data={trend} barSize={7}><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Bar dataKey="clicks" name="Clicks" fill={ac} radius={[3,3,0,0]} opacity={0.9}/><Bar dataKey="impressions" name="Impressions" fill="rgba(0,0,0,0.08)" radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></div>
    </div>
    <div style={CARD}>
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:10}}>
        <div><ST source="SEMrush">Top Keywords by Market</ST><div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.28)",marginTop:-10,marginBottom:14}}>▲ improved · ▼ dropped · AI OV = AI Overview · Brand = cited in AI answer</div></div>
        <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>{seo.markets.map(m=>(<button key={m.key} onClick={()=>setMarket(m.key)} style={{padding:"4px 11px",borderRadius:4,border:"1px solid",borderColor:market===m.key?ac:"rgba(0,0,0,0.08)",background:market===m.key?`${ac}1A`:"transparent",color:market===m.key?ac:"rgba(26,26,46,0.4)",fontFamily:"'Outfit',sans-serif",fontSize:10,fontWeight:600,letterSpacing:"0.05em",cursor:"pointer",whiteSpace:"nowrap"}}>{m.label}</button>))}</div>
      </div>
      <div style={{overflowX:"auto"}}><Tbl compact headers={isAll?["Keyword","Market","Vol/mo","Rank","Δ","CPC","KD","Clicks","Conv","AI OV","Brand"]:["Keyword","Vol/mo","Rank","Δ","CPC","KD","Clicks","Conv","AI OV","Brand"]} rows={kwData.slice(0,isAll?10:8).map(k=>[<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:A.cream,whiteSpace:"nowrap"}}>{k.keyword}</span>,...(isAll?[<span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.45)",whiteSpace:"nowrap"}}>{k.market}</span>]:[]),<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.62)"}}>{fmt(k.volume)}</span>,<RankChip rank={k.rank}/>,<RankArrow d={k.rankDelta}/>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.5)"}}>{k.cpc}</span>,<DiffBar val={k.difficulty}/>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:ac}}>{fmt(k.clicks)}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"#C4A87A"}}>{k.conversions}</span>,<Chk val={k.aiOverview}/>,<Chk val={k.brandInAI} yes={ac}/>])}/></div>
    </div>
    <div style={CARD}><ST source="GA4">Top Performing Pages</ST><Tbl headers={["Page","Sessions","Conversions","Rank"]} rows={seo.topPages.map(r=>[<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:ac}}>{r.page}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:A.cream}}>{fmt(r.sessions)}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#C4A87A"}}>{r.conversions}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,padding:"2px 6px",borderRadius:3,background:"rgba(0,0,0,0.05)",color:"rgba(26,26,46,0.55)"}}>#{r.rank}</span>])}/></div>
  </div>);
}

function SocialTab({brand, dateRange}) {
  const {social,accentColor:ac}=brand;
  const trend = trendData(social.monthly, social.weekly, dateRange);
  return(<div style={{display:"flex",flexDirection:"column",gap:16}}>
    <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
      <KpiCard label="Followers"  value={fmt(social.followers)} accent={ac}/>
      <KpiCard label="Reach"      value={fmt((trend[trend.length-1]||{}).reach||0)} delta={deltaArr(trend,"reach")} accent={ac}/>
      <KpiCard label="Eng Rate"   value={pct(social.engRate)} accent={ac}/>
      <KpiCard label="Link Clicks" value={fmt((trend[trend.length-1]||{}).linkClicks||0)} delta={deltaArr(trend,"linkClicks")} accent={ac}/>
      <KpiCard label="Conversions" value={(trend[trend.length-1]||{}).conversions||0} delta={deltaArr(trend,"conversions")} accent={ac}/>
    </div>
    <div style={CARD}><ST source="Meta API · LinkedIn API · OneUp">Reach, Engagement & Conversions</ST><ResponsiveContainer width="100%" height={210}><AreaChart data={trend}><defs><linearGradient id="s2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={ac} stopOpacity={0.2}/><stop offset="95%" stopColor={ac} stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Area type="monotone" dataKey="reach" name="Reach" stroke={ac} fill="url(#s2)" strokeWidth={2} dot={false}/><Line type="monotone" dataKey="engagements" name="Engagements" stroke="#C4A87A" strokeWidth={2} dot={false}/><Line type="monotone" dataKey="conversions" name="Conversions" stroke="#8B9DC3" strokeWidth={2} dot={false}/></AreaChart></ResponsiveContainer></div>
    <div style={CARD}><ST>Platform Breakdown</ST><Tbl headers={["Platform","Followers","Reach","Impressions","Engagements","Conversions","Source"]} rows={social.channels.map(r=>[<span style={{fontFamily:"'Outfit',sans-serif",fontSize:13,fontWeight:600,color:A.cream}}>{r.name}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.62)"}}>{fmt(r.followers)}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.62)"}}>{fmt(r.reach)}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.62)"}}>{fmt(r.impressions)}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:ac}}>{fmt(r.eng)}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#C4A87A"}}>{r.conversions}</span>,<Tag label={r.source==="direct"?"Direct API":"OneUp"} color={r.source==="direct"?ac:"#8B9DC3"}/>])}/></div>
  </div>);
}

function EmailTab({brand, dateRange}) {
  const {email,accentColor:ac}=brand;
  const trend = trendData(email.monthly, email.weekly, dateRange);
  const espColor = email.esp==="ActiveCampaign"?"#356AE6":"#FFE01B";
  const espText  = email.esp==="ActiveCampaign"?"#356AE6":"#B09000";
  return(<div style={{display:"flex",flexDirection:"column",gap:16}}>
    <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
      <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)",letterSpacing:"0.1em"}}>ESP:</div>
      <Tag label={email.esp} color={espText}/>
      <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.25)",marginLeft:4}}>
        {email.esp==="MailChimp"?"API Key → Account → Extras → API Keys":"API Key + URL → wkfirm.activehosted.com → Settings → Developer"}
      </div>
    </div>
    <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
      <KpiCard label="Subscribers"  value={fmt(email.subscribers)} accent={ac}/>
      <KpiCard label="Open Rate"    value={pct(email.openRate)}    delta={deltaArr(trend,"opens")} accent={ac}/>
      <KpiCard label="Click Rate"   value={pct(email.clickRate)}   delta={deltaArr(trend,"clicks")} accent={ac}/>
      <KpiCard label="Conversions"  value={email.conversions}      delta={deltaArr(trend,"conversions")} accent={ac}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"3fr 2fr",gap:16}}>
      <div style={CARD}><ST source={email.esp}>Opens, Clicks & Conversions</ST><ResponsiveContainer width="100%" height={200}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Line type="monotone" dataKey="opens" name="Opens" stroke={ac} strokeWidth={2} dot={false}/><Line type="monotone" dataKey="clicks" name="Clicks" stroke="#C4A87A" strokeWidth={2} dot={false}/><Line type="monotone" dataKey="conversions" name="Conversions" stroke="#8B9DC3" strokeWidth={2} dot={false}/></LineChart></ResponsiveContainer></div>
      <div style={CARD}><ST source={email.esp}>Sent Volume</ST><ResponsiveContainer width="100%" height={200}><BarChart data={trend} barSize={9}><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Bar dataKey="sent" name="Sent" fill={ac} opacity={0.6} radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></div>
    </div>
    <div style={CARD}><ST>Campaign Breakdown</ST><Tbl headers={["Campaign","Sent","Open Rate","Click Rate","Conversions"]} rows={email.campaigns.map(r=>[<span style={{fontFamily:"'Outfit',sans-serif",fontSize:12,color:A.cream}}>{r.name}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(26,26,46,0.5)"}}>{fmt(r.sent)}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:ac}}>{r.openRate}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#C4A87A"}}>{r.clickRate}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#8B9DC3"}}>{r.conversions}</span>])}/></div>
  </div>);
}

function IntakesTab({brand, dateRange}) {
  const {intakes,accentColor:ac}=brand;
  const trend = trendData(intakes.monthly, intakes.weekly, dateRange);
  return(<div style={{display:"flex",flexDirection:"column",gap:16}}>
    <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
      <KpiCard label="Total Intakes"   value={(trend[trend.length-1]||{}).total||0} delta={deltaArr(trend,"total")} accent={ac} sub="forms + calls"/>
      <KpiCard label="Form Fills"      value={(trend[trend.length-1]||{}).formFills||0} delta={deltaArr(trend,"formFills")} accent={ac} sub="Gravity Forms + Typeform"/>
      <KpiCard label="Call Intakes"    value={(trend[trend.length-1]||{}).calls||0} accent={ac} sub="via CallRail"/>
      <KpiCard label="Conversion Rate" value={pct(intakes.convRate)} accent={ac}/>
      <KpiCard label="Cost per Intake" value={fmtD(intakes.costPerIntake)} accent={ac}/>
      <KpiCard label="Sigma Connected" value="Pending" accent="#C4A87A" sub="REST API + embed"/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"3fr 2fr",gap:16}}>
      <div style={CARD}><ST source="GA4 + CallRail">Form Fills vs Call Intakes</ST><ResponsiveContainer width="100%" height={210}><AreaChart data={trend}><defs><linearGradient id="i1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={ac} stopOpacity={0.22}/><stop offset="95%" stopColor={ac} stopOpacity={0}/></linearGradient><linearGradient id="i2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#C4A87A" stopOpacity={0.15}/><stop offset="95%" stopColor="#C4A87A" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Area type="monotone" dataKey="formFills" name="Form Fills" stroke={ac} fill="url(#i1)" strokeWidth={2} dot={false}/><Area type="monotone" dataKey="calls" name="Calls" stroke="#C4A87A" fill="url(#i2)" strokeWidth={2} dot={false}/><Line type="monotone" dataKey="total" name="Total" stroke="#8B9DC3" strokeWidth={2} dot={false} strokeDasharray="4 3"/></AreaChart></ResponsiveContainer></div>
      <div style={CARD}><ST source="GA4">By Source</ST><div style={{display:"flex",flexDirection:"column",gap:8,marginTop:4}}>{intakes.bySource.map(s=>(<div key={s.source} style={{display:"flex",alignItems:"center",gap:10}}><div style={{fontFamily:"'Outfit',sans-serif",fontSize:11,fontWeight:600,color:A.cream,width:115,flexShrink:0}}>{s.source}</div><div style={{flex:1,height:6,background:"rgba(0,0,0,0.07)",borderRadius:3,overflow:"hidden"}}><div style={{width:`${s.pct}%`,height:"100%",background:ac,borderRadius:3,opacity:0.8}}/></div><span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:ac,width:28,textAlign:"right"}}>{s.intakes}</span></div>))}</div></div>
    </div>
    <div style={CARD}><ST source="Gravity Forms · Typeform · GA4">Form Performance</ST><Tbl headers={["Form","Fills","Conv Rate","Source","Track via"]} rows={intakes.forms.map(r=>[<span style={{fontFamily:"'Outfit',sans-serif",fontSize:12,color:A.cream,fontWeight:500}}>{r.name}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:13,color:ac,fontWeight:500}}>{r.fills}</span>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#C4A87A"}}>{r.convRate}</span>,<Tag label={r.source} color={r.source==="Gravity Forms"?ac:"#8B9DC3"}/>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.48)"}}>GTM → GA4 Event</span>])}/></div>
    <div style={{...CARD,background:"rgba(0,0,0,0.025)"}}>
      <ST>Sigma Integration</ST>
      {[{s:"1",t:"In Sigma, create a read-only API token: Administration → API Tokens",tool:"Sigma"},{s:"2",t:"Identify your intake workbook ID from the URL: app.sigmacomputing.com/workbook/[ID]",tool:"Sigma"},{s:"3",t:"Use Sigma's REST API /v2/workbooks/{id}/exports to pull intake data on schedule",tool:"Sigma API"},{s:"4",t:"Alternatively: embed the Sigma iframe directly — Sigma provides an embed URL per workbook",tool:"Sigma Embed"},{s:"5",t:"Map Sigma columns (date, source, form_name, count) to this dashboard's intake schema",tool:"Dashboard"}].map(item=>(<div key={item.s} style={{display:"flex",alignItems:"flex-start",gap:14,padding:"10px 0",borderBottom:"1px solid rgba(127,177,177,0.06)"}}><div style={{width:22,height:22,borderRadius:"50%",background:"rgba(0,0,0,0.1)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:A.teal}}>{item.s}</span></div><div style={{flex:1,fontFamily:"'Outfit',sans-serif",fontSize:12,color:"rgba(26,26,46,0.8)",lineHeight:1.5}}>{item.t}</div><Tag label={item.tool} color={ac}/></div>))}
    </div>
  </div>);
}

// ════════════════════════════════════════════════════════════════════════════
//  AI SEARCH (date-aware)
// ════════════════════════════════════════════════════════════════════════════
function AISearchTab({brand, dateRange}) {
  const {aiSearch, accentColor:ac} = brand;
  const [sub,setSub] = useState("overview");
  const trend = trendData(aiSearch.monthly, aiSearch.weekly, dateRange);
  const subTabs=[{id:"overview",label:"Overview"},{id:"keywords",label:"Keyword Impact"},{id:"competitors",label:"Competitors"},{id:"mentions",label:"Brand Mentions"}];
  return(
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",gap:2,borderBottom:"1px solid rgba(127,177,177,0.07)",marginBottom:4}}>
        {subTabs.map(t=>(<button key={t.id} onClick={()=>setSub(t.id)} style={{padding:"7px 15px",background:"none",border:"none",cursor:"pointer",fontFamily:"'Outfit',sans-serif",fontSize:11,fontWeight:600,color:sub===t.id?"#A89BC4":"rgba(26,26,46,0.38)",borderBottom:`2px solid ${sub===t.id?"#A89BC4":"transparent"}`,marginBottom:-1,transition:"all 0.13s"}}>{t.label}</button>))}
      </div>
      {sub==="overview"&&(<>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <KpiCard label="AI Overview Presence" value={pct(aiSearch.overviewPresencePct)} accent="#A89BC4" alert/>
          <KpiCard label="Brand Cited in AI"    value={pct(aiSearch.brandCitedPct)} accent={ac}/>
          <KpiCard label="Clicks Lost / period" value={fmt((trend[trend.length-1]||{}).clicksLost||0)} accent="#C07060" alert/>
          <KpiCard label="AI Share of Voice"    value={pct(aiSearch.aiShareOfVoice)} accent="#A89BC4"/>
          <KpiCard label="ChatGPT Mentions"     value={aiSearch.chatGPTMentions} accent={ac}/>
          <KpiCard label="Perplexity Mentions"  value={aiSearch.perplexityMentions} accent={ac}/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16}}>
          <div style={CARD}><ST source="SEMrush AI Toolkit">AI Overview Presence & Brand Citation</ST><ResponsiveContainer width="100%" height={210}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Legend wrapperStyle={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)"}}/><Line type="monotone" dataKey="overviewPresence" name="AI Overview %" stroke="#A89BC4" strokeWidth={2} dot={false}/><Line type="monotone" dataKey="brandCited" name="Brand Cited %" stroke={ac} strokeWidth={2} dot={false}/><Line type="monotone" dataKey="aiMentions" name="AI Mentions" stroke="#C4A87A" strokeWidth={2} dot={false} strokeDasharray="4 3"/></LineChart></ResponsiveContainer></div>
          <div style={CARD}><ST source="GSC">Clicks Lost to AI</ST><ResponsiveContainer width="100%" height={210}><BarChart data={trend} barSize={10}><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Bar dataKey="clicksLost" name="Clicks Lost" fill="#C07060" opacity={0.7} radius={[3,3,0,0]}/><Bar dataKey="organicClicks" name="Organic Clicks" fill={ac} opacity={0.4} radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></div>
        </div>
        <div style={CARD}><ST>AI Visibility by Keyword</ST><div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>{aiSearch.keywordAIBreakdown.map((k,i)=>(<div key={i} style={{background:"rgba(0,0,0,0.025)",border:"1px solid rgba(127,177,177,0.08)",borderRadius:8,padding:"12px 14px"}}><div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:A.cream,marginBottom:10,lineHeight:1.4}}>{k.keyword}</div>{[["AI Overview",k.hasOverview,null],["Brand Cited",k.brandCited,ac],["Competitor",k.competitorCited,"#C07060"]].map(([l,v,y])=>(<div key={l} style={{display:"flex",justifyContent:"space-between",marginBottom:5}}><span style={{fontSize:9,color:"rgba(26,26,46,0.42)",fontFamily:"'Outfit',sans-serif",fontWeight:600,letterSpacing:"0.08em",textTransform:"uppercase"}}>{l}</span><Chk val={v} yes={y||"#7FB1B1"}/></div>))}<div style={{display:"flex",justifyContent:"space-between",marginTop:6}}><span style={{fontSize:9,color:"rgba(26,26,46,0.42)",fontFamily:"'Outfit',sans-serif",fontWeight:600,letterSpacing:"0.08em",textTransform:"uppercase"}}>Clicks Lost</span><span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#C07060"}}>{fmt(k.clicksLost)}</span></div><div style={{marginTop:7}}><Tag label={`${k.opportunity} Opp`} color={k.opportunity==="High"?ac:k.opportunity==="Medium"?"#C4A87A":"rgba(26,26,46,0.55)"}/></div></div>))}</div></div>
      </>)}
      {sub==="keywords"&&(<>
        <div style={{...CARD,background:"rgba(192,112,96,0.04)",borderColor:"rgba(192,112,96,0.18)"}}><ST>AI Cannibalization Table</ST><Tbl compact headers={["Keyword","AI Overview","Brand Cited","Competitor","Est. Clicks Lost","Opportunity"]} rows={aiSearch.keywordAIBreakdown.map(k=>[<span style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:A.cream}}>{k.keyword}</span>,<Chk val={k.hasOverview}/>,<Chk val={k.brandCited} yes={ac}/>,<Chk val={k.competitorCited} yes="#C07060" no="rgba(26,26,46,0.22)"/>,<span style={{fontFamily:"'DM Mono',monospace",fontSize:12,color:"#C07060"}}>{fmt(k.clicksLost)}</span>,<Tag label={k.opportunity} color={k.opportunity==="High"?ac:k.opportunity==="Medium"?"#C4A87A":"rgba(26,26,46,0.55)"}/>])}/></div>
        <div style={CARD}><ST>Action Plan</ST>{[{a:"Add structured FAQ schema to top-10 ranking pages",impact:"High",effort:"Low"},{a:"Create Featured Snippet-optimized content for high-loss keywords",impact:"High",effort:"Medium"},{a:"Submit brand info to Wikidata & Google Knowledge Graph",impact:"Medium",effort:"Low"},{a:"Optimize E-E-A-T signals and author bios sitewide",impact:"High",effort:"Medium"},{a:"Build topical authority clusters around high-loss keyword groups",impact:"High",effort:"High"},{a:"Optimize Google Business Profile for local AI Overview queries",impact:"Medium",effort:"Low"}].map((item,i)=>(<div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:"1px solid rgba(127,177,177,0.05)"}}><div style={{flex:1,fontFamily:"'Outfit',sans-serif",fontSize:12,color:A.cream}}>{item.a}</div><Tag label={`Impact: ${item.impact}`} color={item.impact==="High"?ac:"#C4A87A"}/><Tag label={`Effort: ${item.effort}`} color={item.effort==="Low"?"#7FB1B1":item.effort==="Medium"?"#C4A87A":"#B07D6A"}/></div>))}</div>
      </>)}
      {sub==="competitors"&&(<>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>{aiSearch.competitorAI.map(c=>(<div key={c.name} style={{...CARD,flex:1,minWidth:140}}><div style={{fontFamily:"'Outfit',sans-serif",fontSize:12,fontWeight:600,color:A.cream,marginBottom:12}}>{c.name}</div><div style={{marginBottom:7}}><div style={{...LBL,marginBottom:4}}>Google AI</div><ScoreBar val={c.overviewPct} color="#A89BC4"/></div><div style={{marginBottom:7}}><div style={{...LBL,marginBottom:4}}>ChatGPT</div><ScoreBar val={c.chatGPTPct} color="#C4A87A"/></div><div><div style={{...LBL,marginBottom:4}}>Perplexity</div><ScoreBar val={c.perplexityPct} color={ac}/></div></div>))}</div>
        <div style={CARD}><ST>Competitor AI Visibility Radar</ST><ResponsiveContainer width="100%" height={280}><RadarChart data={[{s:"Google AI",brand:aiSearch.brandCitedPct,...Object.fromEntries(aiSearch.competitorAI.map(c=>[c.name.split(" ")[0],c.overviewPct]))},{s:"ChatGPT",brand:Math.round(aiSearch.chatGPTMentions/2),...Object.fromEntries(aiSearch.competitorAI.map(c=>[c.name.split(" ")[0],c.chatGPTPct]))},{s:"Perplexity",brand:Math.round(aiSearch.perplexityMentions/2),...Object.fromEntries(aiSearch.competitorAI.map(c=>[c.name.split(" ")[0],c.perplexityPct]))},{s:"Share of Voice",brand:aiSearch.aiShareOfVoice,...Object.fromEntries(aiSearch.competitorAI.map(c=>[c.name.split(" ")[0],Math.round(c.citedCount*1.5)]))}]}><PolarGrid stroke="rgba(0,0,0,0.08)"/><PolarAngleAxis dataKey="s" tick={{fill:"rgba(26,26,46,0.42)",fontSize:11,fontFamily:"'DM Mono'"}}/><PolarRadiusAxis tick={{fill:"rgba(26,26,46,0.25)",fontSize:9,fontFamily:"'DM Mono'"}} axisLine={false}/><Radar name={brand.name} dataKey="brand" stroke={ac} fill={ac} fillOpacity={0.15}/>{aiSearch.competitorAI.slice(0,2).map((c,i)=>(<Radar key={c.name} name={c.name} dataKey={c.name.split(" ")[0]} stroke={["#C4A87A","#8B9DC3"][i]} fill={["#C4A87A","#8B9DC3"][i]} fillOpacity={0.08}/>))}<Legend wrapperStyle={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)"}}/></RadarChart></ResponsiveContainer></div>
      </>)}
      {sub==="mentions"&&(<>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <KpiCard label="ChatGPT / mo"    value={aiSearch.chatGPTMentions}    accent={ac}/>
          <KpiCard label="Perplexity / mo" value={aiSearch.perplexityMentions} accent={ac}/>
          <KpiCard label="AI SOV"          value={pct(aiSearch.aiShareOfVoice)} accent="#A89BC4"/>
          <KpiCard label="Brand in Overview" value={pct(aiSearch.brandCitedPct)} accent={ac}/>
        </div>
        <div style={CARD}><ST source="SEMrush · Manual">AI Mention Trend</ST><ResponsiveContainer width="100%" height={210}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)"/><XAxis dataKey="month" {...AX} interval="preserveStartEnd"/><YAxis {...AX}/><Tooltip content={<CT/>}/><Legend wrapperStyle={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.42)"}}/><Line type="monotone" dataKey="aiMentions" name="AI Mentions" stroke={ac} strokeWidth={2} dot={false}/><Line type="monotone" dataKey="brandCited" name="Google AI Cited %" stroke="#A89BC4" strokeWidth={2} dot={false}/><Line type="monotone" dataKey="overviewPresence" name="Overview Present %" stroke="#C4A87A" strokeWidth={2} dot={false} strokeDasharray="4 3"/></LineChart></ResponsiveContainer></div>
        <div style={{...CARD,background:"rgba(0,0,0,0.025)"}}><ST>How to Grow AI Visibility</ST>{[{tip:"Build Wikidata / Wikipedia entry for brand & key attorneys",platform:"All AI"},{tip:"Get cited on Justia, Avvo, Martindale & major legal directories",platform:"Google SGE"},{tip:"Create structured FAQ content for common legal questions",platform:"All AI"},{tip:"Earn podcast, news, and legal publication mentions",platform:"ChatGPT · Perplexity"},{tip:"Earn .gov / .edu backlinks and submit press releases",platform:"All AI"},{tip:"Optimize Google Business Profile for local AI Overview queries",platform:"Google SGE"}].map((item,i)=>(<div key={i} style={{display:"flex",alignItems:"flex-start",gap:12,padding:"10px 0",borderBottom:"1px solid rgba(127,177,177,0.05)"}}><span style={{color:ac,fontSize:14,marginTop:1,flexShrink:0}}>→</span><div style={{flex:1,fontFamily:"'Outfit',sans-serif",fontSize:12,color:A.cream,lineHeight:1.5}}>{item.tip}</div><Tag label={item.platform} color="#A89BC4"/></div>))}</div>
      </>)}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  INTEGRATIONS PANEL
// ════════════════════════════════════════════════════════════════════════════
function IntegrationsPanel({brand,onClose}){
  const src=[
    {name:"SEMrush",              key:"semrush",       desc:"Keywords, rankings, AI Overview presence, backlinks",           method:"API Key → SEMrush → Subscription → API"},
    {name:"Google Analytics 4",   key:"ga4",           desc:"Sessions, conversions, intake events, traffic by source",       method:"Service Account JSON → Google Cloud Console"},
    {name:"Google Search Console",key:"gsc",           desc:"Impressions, clicks, avg. position per query/page",             method:"Same OAuth as GA4 — add property in GSC"},
    {name:"Google Tag Manager",   key:"gtm",           desc:"Instrument form submits, call clicks → fires GA4 events",       method:"Publish container with Form Submit + GA4 Event tags"},
    {name:"CallRail",             key:"callrail",      desc:"Call attribution, organic intake calls per market",             method:"API Key → CallRail → Settings → Integrations"},
    {name:"OneUp",                key:"oneup",         desc:"Post scheduling analytics (publishing layer)",                  method:"API Key → OneUp Settings → API Access"},
    {name:"Meta Business Suite",  key:"meta",          desc:"Facebook & Instagram organic reach, impressions, engagement",   method:"Meta Developer App → Graph API long-lived token"},
    {name:"LinkedIn Analytics",   key:"linkedin",      desc:"Page analytics, follower growth, organic post performance",     method:"LinkedIn Developer App → OAuth 2.0"},
    {name:"Twitter/X",            key:"twitter",       desc:"Organic post reach, impressions, engagement",                   method:"X Developer Portal → App → API v2 Bearer Token"},
    {name:`${brand.esp}`,         key:brand.esp==="MailChimp"?"mailchimp":"activecampaign", desc:`Email campaigns, open/click rates, list health`,method:brand.esp==="MailChimp"?"API Key → Account → Extras → API Keys":"API Key + URL → wkfirm.activehosted.com → Settings → Developer"},
    {name:"Gravity Forms",        key:"gravityforms",  desc:"Form fills tracked via GTM → GA4 conversion events",           method:"No API — GTM Form Submit trigger fires GA4 event"},
    {name:"Cision / PR Newswire", key:"cision",        desc:"Press release reach, media placements (Postman & Keller)",     method:"Cision API Key → Media Intelligence → Developer"},
    {name:"Sigma",                key:"sigma",         desc:"Intake data from your data warehouse via Sigma workbooks",      method:"Admin Token → REST API /v2/workbooks/{id}/exports"},
    {name:"HotJar",               key:"hotjar",        desc:"Funnel drop-off, heatmaps (visual — no live API)",              method:"Export CSV → Zapier → Google Sheets → dashboard"},
    {name:"Linktree",             key:"linktree",      desc:"Link traffic attributed via UTM params in GA4",                 method:"No API — append ?utm_source=linktree to all bio links"},
    {name:"iHeart / Audacy",      key:"iheart",        desc:"Partnership reach & campaign performance",                      method:"Partner media report CSV upload or direct campaign API"},
    {name:"Zapier",               key:"zapier",        desc:"Bridge for HotJar, Typeform, Eventbrite, custom data",          method:"Zap: trigger → GA4 Measurement Protocol or Sheets"},
  ];
  const sc={connected:A.teal,pending:"#C4A87A",disconnected:"rgba(26,26,46,0.22)",["n/a"]:"rgba(26,26,46,0.15)"};
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(255,255,255,0.98)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:200}}>
      <div style={{background:"#FFFFFF",border:"1px solid rgba(127,177,177,0.14)",borderRadius:14,padding:"26px 24px",width:660,maxHeight:"88vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div><div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,color:A.cream}}>Data Integrations</div><div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.35)",marginTop:4}}>Connection method for each source — {brand.name}</div></div>
          <button onClick={onClose} style={{background:"none",border:"none",color:"rgba(26,26,46,0.42)",cursor:"pointer",fontSize:20,lineHeight:1}}>✕</button>
        </div>
        {src.map(s=>{
          const status=brand.integrations[s.key]||"disconnected";
          return(<div key={s.key} style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",padding:"11px 0",borderBottom:"1px solid rgba(127,177,177,0.07)"}}><div style={{flex:1}}><div style={{fontFamily:"'Outfit',sans-serif",fontSize:13,fontWeight:600,color:A.cream}}>{s.name}</div><div style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.38)",marginTop:3}}>{s.desc}</div><div style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:"rgba(127,177,177,0.45)",marginTop:4}}>→ {s.method}</div></div><div style={{display:"flex",alignItems:"center",gap:7,flexShrink:0,marginLeft:16,marginTop:3}}><span style={{width:6,height:6,borderRadius:"50%",background:sc[status]||sc.disconnected}}/><span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:sc[status]||sc.disconnected,textTransform:"capitalize",whiteSpace:"nowrap"}}>{status}</span></div></div>);
        })}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  APP
// ════════════════════════════════════════════════════════════════════════════
const TABS=[
  {id:"overview",     label:"Overview"},
  {id:"ai",           label:"AI Search"},
  {id:"seo",          label:"SEO"},
  {id:"social",       label:"Social"},
  {id:"email",        label:"Email"},
  {id:"intakes",      label:"Intakes"},
  {id:"events",       label:"Events"},
  {id:"partnerships", label:"Partnerships"},
  {id:"brand",        label:"Brand"},
];

function App(){
  const [brands]         = useState(DEFAULT_BRANDS);
  const [bIdx, setBIdx]  = useState(0);
  const [tab,  setTab]   = useState("overview");
  const [showI,setShowI] = useState(false);
  const [dateRange, setDateRange] = useState({
    granularity:"monthly", monthStart:0, monthEnd:8, weekStart:0, weekEnd:35
  });

  const brand = brands[bIdx];
  const ac    = brand.accentColor;

  return(
    <div style={{minHeight:"100vh",background:A.bg,color:A.cream,fontFamily:"'Outfit',sans-serif",backgroundImage:"radial-gradient(ellipse 55% 35% at 10% 0%, rgba(74,144,144,0.06) 0%,transparent 70%), radial-gradient(ellipse 50% 30% at 90% 100%, rgba(74,144,144,0.04) 0%,transparent 70%)"}}>
      {showI && <IntegrationsPanel brand={brand} onClose={()=>setShowI(false)}/>}

      {/* Header */}
      <div style={{borderBottom:"1px solid rgba(127,177,177,0.09)",padding:"12px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",background:"rgba(244,242,238,0.95)",backdropFilter:"blur(10px)",position:"sticky",top:0,zIndex:10,flexWrap:"wrap",gap:10}}>
        <div style={{display:"flex",alignItems:"baseline",gap:10}}>
          <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,fontWeight:600,letterSpacing:"0.22em",color:A.cream,textTransform:"uppercase"}}>ATTICOR</span>
          <span style={{fontFamily:"'Outfit',sans-serif",fontSize:9,fontWeight:600,letterSpacing:"0.14em",color:A.teal,textTransform:"uppercase",opacity:0.6}}>Organic Studio</span>
        </div>
        <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
          {brands.map((b,i)=>(<button key={i} onClick={()=>{setBIdx(i);setTab("overview");}} style={{padding:"5px 13px",borderRadius:5,cursor:"pointer",border:`1px solid ${bIdx===i?b.accentColor:"rgba(0,0,0,0.08)"}`,background:bIdx===i?`${b.accentColor}18`:"transparent",color:bIdx===i?b.accentColor:"rgba(26,26,46,0.42)",fontFamily:"'Outfit',sans-serif",fontSize:11,fontWeight:600,letterSpacing:"0.03em",transition:"all 0.15s",whiteSpace:"nowrap"}}>{b.name}</button>))}
          <button onClick={()=>setShowI(true)} style={{marginLeft:6,padding:"5px 12px",borderRadius:5,border:"1px solid rgba(127,177,177,0.13)",background:"rgba(0,0,0,0.04)",color:A.teal,fontFamily:"'Outfit',sans-serif",fontSize:11,fontWeight:600,letterSpacing:"0.05em",cursor:"pointer"}}>⚙ Connect</button>
        </div>
      </div>

      <div style={{padding:"22px 24px",maxWidth:1440,margin:"0 auto"}}>
        {/* Brand heading */}
        <div style={{marginBottom:14,display:"flex",alignItems:"baseline",gap:12,flexWrap:"wrap"}}>
          <h1 style={{fontFamily:"'Cormorant Garamond',serif",fontSize:28,fontWeight:500,color:A.cream,margin:0}}>{brand.name}</h1>
          <span style={{width:5,height:5,borderRadius:"50%",background:ac,display:"inline-block",marginBottom:3}}/>
          <span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"rgba(26,26,46,0.35)",letterSpacing:"0.1em"}}>ORGANIC PERFORMANCE</span>
        </div>

        {/* Date range picker — global */}
        <div style={{marginBottom:18}}>
          <DateRangePicker dateRange={dateRange} setDateRange={setDateRange} ac={ac}/>
        </div>

        {/* Tab bar */}
        <div style={{display:"flex",gap:2,marginBottom:22,borderBottom:"1px solid rgba(127,177,177,0.08)",overflowX:"auto"}}>
          {TABS.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{
              padding:"8px 14px",background:"none",border:"none",cursor:"pointer",
              fontFamily:"'Outfit',sans-serif",fontSize:11,fontWeight:600,letterSpacing:"0.04em",
              color:tab===t.id?(t.id==="ai"?"#A89BC4":ac):"rgba(26,26,46,0.38)",
              borderBottom:`2px solid ${tab===t.id?(t.id==="ai"?"#A89BC4":ac):"transparent"}`,
              marginBottom:-1,transition:"all 0.14s",whiteSpace:"nowrap",
            }}>{t.label}
            {t.id==="ai"&&<span style={{fontSize:8,marginLeft:4,padding:"1px 4px",borderRadius:3,background:"rgba(168,155,196,0.2)",color:"#A89BC4",verticalAlign:"middle"}}>NEW</span>}
            </button>
          ))}
        </div>

        {tab==="overview"     && <OverviewTab     brand={brand} dateRange={dateRange}/>}
        {tab==="ai"           && <AISearchTab     brand={brand} dateRange={dateRange}/>}
        {tab==="seo"          && <SeoTab          brand={brand} dateRange={dateRange}/>}
        {tab==="social"       && <SocialTab       brand={brand} dateRange={dateRange}/>}
        {tab==="email"        && <EmailTab        brand={brand} dateRange={dateRange}/>}
        {tab==="intakes"      && <IntakesTab      brand={brand} dateRange={dateRange}/>}
        {tab==="events"       && <EventsTab       brand={brand} dateRange={dateRange}/>}
        {tab==="partnerships" && <PartnershipsTab brand={brand} dateRange={dateRange}/>}
        {tab==="brand"        && <BrandPerfTab    brand={brand} dateRange={dateRange}/>}

        <div style={{marginTop:28,paddingTop:14,borderTop:"1px solid rgba(127,177,177,0.06)",display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
          <span style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:"rgba(26,26,46,0.18)",letterSpacing:"0.06em"}}>SEMRUSH · GA4 · GSC · GTM · ONEUP · META · LINKEDIN · CALLRAIL · CISION · GRAVITY FORMS · SIGMA · MAILCHIMP · ACTIVECAMPAIGN · IHEART · AUDACY</span>
          <span style={{fontFamily:"'DM Mono',monospace",fontSize:9,color:"rgba(26,26,46,0.18)",letterSpacing:"0.06em"}}>ATTICOR INTERNAL · {new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Password Gate ────────────────────────────────────────────────────────────
const DASHBOARD_PASSWORD = "atticor2026";

function PasswordGate() {
  const [input,    setInput]    = useState("");
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem("atticor_auth") === "1");
  const [error,    setError]    = useState(false);
  const [show,     setShow]     = useState(false);

  const attempt = () => {
    if (input === DASHBOARD_PASSWORD) {
      sessionStorage.setItem("atticor_auth", "1");
      setUnlocked(true);
      setError(false);
    } else {
      setError(true);
      setInput("");
    }
  };

  if (unlocked) return <App />;

  return (
    <div style={{minHeight:"100vh", background:"#F4F2EE", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Outfit',sans-serif"}}>
      <div style={{background:"#FFFFFF", border:"1px solid rgba(0,0,0,0.09)", borderRadius:16, padding:"48px 44px", width:380, boxShadow:"0 4px 40px rgba(0,0,0,0.07)"}}>

        {/* Logo */}
        <div style={{textAlign:"center", marginBottom:32}}>
          <div style={{fontFamily:"'Cormorant Garamond',serif", fontSize:28, fontWeight:600, letterSpacing:"0.22em", color:"#1A1A2E", textTransform:"uppercase"}}>ATTICOR</div>
          <div style={{fontSize:10, fontWeight:600, letterSpacing:"0.14em", color:"#4A9090", textTransform:"uppercase", marginTop:4}}>Organic Studio</div>
        </div>

        {/* Field */}
        <div style={{marginBottom:14}}>
          <div style={{fontSize:10, fontWeight:600, letterSpacing:"0.12em", textTransform:"uppercase", color:"rgba(26,26,46,0.38)", marginBottom:8}}>Password</div>
          <div style={{position:"relative"}}>
            <input
              type={show ? "text" : "password"}
              value={input}
              onChange={e => { setInput(e.target.value); setError(false); }}
              onKeyDown={e => e.key === "Enter" && attempt()}
              placeholder="Enter password"
              style={{width:"100%", padding:"11px 40px 11px 14px", borderRadius:8, border:`1px solid ${error ? "#C07060" : "rgba(0,0,0,0.12)"}`, fontFamily:"'Outfit',sans-serif", fontSize:13, color:"#1A1A2E", background:"#FAFAFA", outline:"none", boxSizing:"border-box", transition:"border 0.15s"}}
            />
            <button onClick={() => setShow(s => !s)} style={{position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", fontSize:13, color:"rgba(26,26,46,0.35)"}}>
              {show ? "🙈" : "👁"}
            </button>
          </div>
          {error && <div style={{fontSize:11, color:"#C07060", marginTop:6, fontFamily:"'DM Mono',monospace"}}>Incorrect password — try again</div>}
        </div>

        {/* Button */}
        <button onClick={attempt} style={{width:"100%", padding:"12px", borderRadius:8, border:"none", background:"#4A9090", color:"#FFFFFF", fontFamily:"'Outfit',sans-serif", fontSize:13, fontWeight:700, letterSpacing:"0.04em", cursor:"pointer"}}>
          Enter Dashboard
        </button>

        <div style={{textAlign:"center", marginTop:20, fontSize:10, color:"rgba(26,26,46,0.25)", fontFamily:"'DM Mono',monospace", letterSpacing:"0.06em"}}>ATTICOR INTERNAL USE ONLY</div>
      </div>
    </div>
  );
}

export default PasswordGate;