import type { Lang, Test } from './types'

export interface ScoreResult {
  score: number
  detail: string
}

/* Ported verbatim from the original scoring function (kept behaviour-identical).
   Branches below handle tests whose scoring is not a plain sum. */

export function computeScore(t: Test, answers: number[], lang: Lang): ScoreResult {
  // `a` mirrors the original verbatim port; every question is answered before scoring.
  const a: any = answers
  if(t.id==='catq'){
    const g: Record<string, number> = {Compensation:0,Masking:0,Assimilation:0};
    a.forEach((v: number, i: number) =>{g[t.items[i].group as string]+=t.values[i][v]});
    const total=g.Compensation+g.Masking+g.Assimilation;
    const fr=`<p><b>Compensation :</b> ${g.Compensation}/63 · <b>Masquage :</b> ${g.Masking}/56 · <b>Assimilation :</b> ${g.Assimilation}/56</p><p>Total ${total}/175. Repère indicatif ~100 ; pas de seuil diagnostique. Le masquage se retrouve aussi chez les personnes non autistes.</p>`;
    const enD=`<p><b>Compensation:</b> ${g.Compensation}/63 · <b>Masking:</b> ${g.Masking}/56 · <b>Assimilation:</b> ${g.Assimilation}/56</p><p>Total ${total}/175. Indicative reference ~100; no diagnostic cut-off. Camouflaging also occurs in non-autistic people.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='iesr'){
    let total=0;const g: Record<string, number> = {Intrusion:0,Avoidance:0,Arousal:0};
    a.forEach((v: number, i: number) =>{total+=v;g[t.items[i].group as string]+=v});
    const fr=`<p><b>Intrusion :</b> ${g.Intrusion}/32 · <b>Évitement :</b> ${g.Avoidance}/32 · <b>Hypervigilance :</b> ${g.Arousal}/24</p><p>Total ${total}/88 (seuil ≥33 pour un TSPT probable).</p>`;
    const enD=`<p><b>Intrusion:</b> ${g.Intrusion}/32 · <b>Avoidance:</b> ${g.Avoidance}/32 · <b>Arousal:</b> ${g.Arousal}/24</p><p>Total ${total}/88 (cut-off ≥33 for probable PTSD).</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='asrs'){
    let shaded=0,partB=0;
    a.forEach((v: number, i: number) =>{if(i<6){if(v>=(i<3?2:3))shaded++}else if(v>=3)partB++});
    const score=a.slice(0,6).reduce((x: number, y: number) =>x+(y||0),0);
    const fr=`<p><b>Règle officielle (Partie A) :</b> ${shaded}/6 items dans la zone grisée → ${shaded>=4?'<b>dépistage positif</b>':'dépistage négatif'} (seuil ≥4). Items 1–3 dès « Parfois », items 4–6 dès « Souvent ».</p><p><b>Score continu :</b> ${score}/24 (seuil ≥14). Partie B : ${partB} réponse(s) « Souvent / Très souvent » à discuter.</p>`;
    const en=`<p><b>Official Part A rule:</b> ${shaded}/6 items in the shaded range → ${shaded>=4?'<b>positive screen</b>':'negative screen'} (cut-off ≥4). Items 1–3 count from 'Sometimes', items 4–6 from 'Often'.</p><p><b>Continuous score:</b> ${score}/24 (cut-off ≥14). Part B: ${partB} 'Often / Very often' answer(s) to discuss.</p>`;
    return {score,detail:lang==='fr'?fr:en};
  }
  if(t.id==='narq'){
    let total=0;const g: Record<string, number> = {Admiration:0,Rivalry:0};
    a.forEach((v: number, i: number) =>{const p=t.values[i][v];total+=p;g[t.items[i].group as string]+=p});
    const mean=total/18,adm=g.Admiration/9,riv=g.Rivalry/9;
    const fr=`<p><b>Moyenne globale :</b> ${mean.toFixed(2)}/6 · <b>Admiration :</b> ${adm.toFixed(2)}/6 · <b>Rivalité :</b> ${riv.toFixed(2)}/6.</p><p>Pas de seuil clinique.</p>`;
    const en=`<p><b>Overall mean:</b> ${mean.toFixed(2)}/6 · <b>Admiration:</b> ${adm.toFixed(2)}/6 · <b>Rivalry:</b> ${riv.toFixed(2)}/6.</p><p>No clinical cut-off.</p>`;
    return {score:Math.round(mean*10)/10,detail:lang==='fr'?fr:en};
  }
  if(t.id==='sd3n'){
    let total=0;a.forEach((v: number, i: number) =>total+=t.values[i][v]);const mean=total/9;
    const fr=`<p><b>Moyenne narcissisme :</b> ${mean.toFixed(2)}/5 (somme ${total}/45 ; items 2, 6, 8 inversés).</p><p>Moyenne publiée 2,8 (ÉT 0,88), &gt;3,68 hors plage typique.</p>`;
    const en=`<p><b>Narcissism mean:</b> ${mean.toFixed(2)}/5 (sum ${total}/45; items 2, 6, 8 reversed).</p><p>Published mean 2.8 (SD 0.88), &gt;3.68 outside typical range.</p>`;
    return {score:Math.round(mean*100)/100,detail:lang==='fr'?fr:en};
  }
  if(t.id==='hsns'){
    let total=0;a.forEach((v: number, i: number) =>total+=t.values[i][v]);
    const fr=`<p><b>Total :</b> ${total}/50. Moyenne étudiante ≈29,4 (aucun seuil clinique).</p>`;
    const en=`<p><b>Total:</b> ${total}/50. Student mean ≈29.4 (no clinical cut-off).</p>`;
    return {score:total,detail:lang==='fr'?fr:en};
  }
  if(t.id==='desii'){
    let total=0;a.forEach((v: number, i: number) =>total+=t.values[i][v]);const mean=total/28;
    const fr=`<p><b>Score DES-II :</b> ${mean.toFixed(1)}/100 (moyenne des 28 items). Seuil ≥30.</p><p>L'item 27 (voix intérieures) est un signal d'alerte.</p>`;
    const enD=`<p><b>DES-II score:</b> ${mean.toFixed(1)}/100 (mean of 28 items). Cut-off ≥30.</p><p>Item 27 (inner voices) is a red flag.</p>`;
    return {score:Math.round(mean*10)/10,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='cbi'){
    const g: Record<string, number> = {Personal:0,Work:0,Client:0};
    a.forEach((v: number, i: number) =>{g[t.items[i].group as string]+=t.values[i][v]});
    const p=g.Personal/6,w=g.Work/7,c=g.Client/6;
    const fr=`<p><b>Épuisement personnel :</b> ${p.toFixed(0)}/100 · <b>lié au travail :</b> ${w.toFixed(0)}/100 · <b>lié aux clients/études :</b> ${c.toFixed(0)}/100.</p><p>Repères indicatifs : 0–24 faible, 25–49 modéré, 50–74 élevé, 75–100 très élevé. Pas de seuil diagnostique.</p>`;
    const enD=`<p><b>Personal exhaustion:</b> ${p.toFixed(0)}/100 · <b>work-related:</b> ${w.toFixed(0)}/100 · <b>client/study-related:</b> ${c.toFixed(0)}/100.</p><p>Illustrative bands: 0–24 low, 25–49 moderate, 50–74 high, 75–100 very high. No diagnostic cut-off.</p>`;
    return {score:Math.round((p+w+c)/3),detail:lang==='fr'?fr:enD};
  }
  if(t.id==='nss'){
    const g: Record<string, number> = {Deficit:0,Healthy:0,Extreme:0};
    a.forEach((v: number, i: number) =>{g[t.items[i].group as string]+=t.values[i][v]});
    const spectrum=(g.Extreme>=42?8:g.Extreme>=35?7:g.Healthy>=47?6:g.Healthy>=43?5:g.Healthy>=39?4:g.Deficit>=25?3:2);
    const intro=(g.Deficit>=35&&g.Extreme>=35);
    const fr=`<p><b>Déficit (échoïsme) :</b> ${g.Deficit}/50 (moyenne 28) · <b>Sain :</b> ${g.Healthy}/50 (moyenne 39) · <b>Extrême :</b> ${g.Extreme}/50 (moyenne 27).</p><p>Position indicative sur le spectre 0–10 : <b>${spectrum}</b>${intro?' — profil déficit + extrême élevés (narcissisme introverti possible).':''}</p><p>Repères : Déficit ≥35 ; Sain ≥43 ; Extrême 35–41 ≈ 7, ≥42 ≈ 8. Ce n'est pas un diagnostic.</p>`;
    const enD=`<p><b>Deficit (echoism):</b> ${g.Deficit}/50 (mean 28) · <b>Healthy:</b> ${g.Healthy}/50 (mean 39) · <b>Extreme:</b> ${g.Extreme}/50 (mean 27).</p><p>Indicative position on the 0–10 spectrum: <b>${spectrum}</b>${intro?' — high Deficit + high Extreme (possible introverted narcissism).':''}</p><p>Bands: Deficit ≥35; Healthy ≥43; Extreme 35–41 ≈ 7, ≥42 ≈ 8. Not a diagnosis.</p>`;
    return {score:spectrum,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='brs'){
    let total=0;a.forEach((v: number, i: number) =>total+=t.values[i][v]);const mean=total/6;
    const fr=`<p><b>Score moyen :</b> ${mean.toFixed(2)}/5 (items 2, 4, 6 inversés). &lt;3 faible · 3–4,30 normal · &gt;4,30 élevé.</p>`;
    const enD=`<p><b>Mean score:</b> ${mean.toFixed(2)}/5 (items 2, 4, 6 reversed). &lt;3 low · 3–4.30 normal · &gt;4.30 high.</p>`;
    return {score:Math.round(mean*100)/100,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='mspss'){
    const g: Record<string, number> = {Family:0,Friends:0,Other:0};a.forEach((v: number, i: number) =>{g[t.items[i].group as string]+=t.values[i][v]});
    const total=g.Family+g.Friends+g.Other;
    const fr=`<p><b>Famille :</b> ${(g.Family/4).toFixed(1)}/7 · <b>Amis :</b> ${(g.Friends/4).toFixed(1)}/7 · <b>Personne importante :</b> ${(g.Other/4).toFixed(1)}/7</p><p>Total ${total}/84 (repères : 12–35 faible, 36–60 moyen, 61–84 élevé).</p>`;
    const enD=`<p><b>Family:</b> ${(g.Family/4).toFixed(1)}/7 · <b>Friends:</b> ${(g.Friends/4).toFixed(1)}/7 · <b>Significant other:</b> ${(g.Other/4).toFixed(1)}/7</p><p>Total ${total}/84 (bands: 12–35 low, 36–60 medium, 61–84 high).</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='dass21'){
    const g: Record<string, number> = {Depression:0,Anxiety:0,Stress:0};
    a.forEach((v: number, i: number) =>{g[t.items[i].group as string]+=t.values[i][v]});
    const d=g.Depression*2,an=g.Anxiety*2,s=g.Stress*2;
    const sev=(v: number, c: number[]) =>v>=c[3]?4:v>=c[2]?3:v>=c[1]?2:v>=c[0]?1:0;
    const idx=Math.max(sev(d,[10,14,21,28]),sev(an,[8,10,15,20]),sev(s,[15,19,26,34]));
    const names=['Normal','Léger','Modéré','Sévère','Extrêmement sévère'];
    const en=['Normal','Mild','Moderate','Severe','Extremely severe'];
    const fr=`<p><b>Dépression :</b> ${d}/42 · <b>Anxiété :</b> ${an}/42 · <b>Stress :</b> ${s}/42 (scores doublés).</p><p>Niveau maximal : <b>${names[idx]}</b>. L'item 21 est un signal d'alerte.</p>`;
    const enD=`<p><b>Depression:</b> ${d}/42 · <b>Anxiety:</b> ${an}/42 · <b>Stress:</b> ${s}/42 (doubled scores).</p><p>Highest level: <b>${en[idx]}</b>. Item 21 is a red flag.</p>`;
    return {score:idx*10,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='pcl5'){
    let total=0;const g: Record<string, number> = {B:0,C:0,D:0,E:0};
    a.forEach((v: number, i: number) =>{const p=t.values[i][v];total+=p;g[t.items[i].group as string]+=p});
    const b=a.filter((v: number)=>v>=2).length;
    const rule=(g.B>=1&&g.C>=1&&g.D>=2&&g.E>=2);
    const fr=`<p><b>Total :</b> ${total}/80 · <b>Intrusions :</b> ${g.B}/20 · <b>Évitement :</b> ${g.C}/8 · <b>Cognitions/humeur :</b> ${g.D}/28 · <b>Hypervigilance :</b> ${g.E}/24.</p><p>${b} item(s) coté(s) ≥2. Règle DSM-5 : ${rule?'critères symptomiques remplis (provisoire)':'critères symptomiques non remplis'}.</p>`;
    const enD=`<p><b>Total:</b> ${total}/80 · <b>Intrusions:</b> ${g.B}/20 · <b>Avoidance:</b> ${g.C}/8 · <b>Cognition/mood:</b> ${g.D}/28 · <b>Arousal:</b> ${g.E}/24.</p><p>${b} item(s) rated ≥2. DSM-5 rule: ${rule?'symptom criteria met (provisional)':'symptom criteria not met'}.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='itq'){
    let total=0;const g: Record<string, number> = {};
    a.forEach((v: number, i: number) =>{const p=t.values[i][v];total+=p;const k=t.items[i].group as string;g[k]=(g[k]||0)+p});
    const hi=(n: number) =>a[n-1]>=2;
    const pts=(hi(1)||hi(2))&&(hi(3)||hi(4))&&(hi(5)||hi(6))&&(hi(7)||hi(8)||hi(9));
    const dso=(hi(10)||hi(11))&&(hi(12)||hi(13))&&(hi(14)||hi(15))&&(hi(16)||hi(17)||hi(18));
    const res=!pts?'no':(dso?'cptsd':'ptsd');
    const fr=`<p><b>Score PTSD :</b> ${g.PTSD||0}/24 · <b>Score DSO :</b> ${g.DSO||0}/24.</p><p>Résultat provisoire : <b>${res==='cptsd'?'TSPT complexe':res==='ptsd'?'TSPT':'ni TSPT ni TSPT-C'}</b>. Seul un entretien structuré confirme.</p>`;
    const enD=`<p><b>PTSD score:</b> ${g.PTSD||0}/24 · <b>DSO score:</b> ${g.DSO||0}/24.</p><p>Provisional result: <b>${res==='cptsd'?'complex PTSD':res==='ptsd'?'PTSD':'neither PTSD nor CPTSD'}</b>. Only a structured interview can confirm.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='mdq'){
    const yes=a.slice(0,13).filter((v: number)=>v===1).length;
    const same=a[13]===1, imp=a[14]>=2;
    const pos=yes>=7&&same&&imp;
    const fr=`<p><b>Symptômes cochés :</b> ${yes}/13 · <b>Même période :</b> ${same?'oui':'non'} · <b>Retentissement :</b> ${a[14]===0?'aucun':a[14]===1?'mineur':a[14]===2?'modéré':'sérieux'}.</p><p>${pos?'<b>Dépistage positif</b> : avis psychiatrique conseillé.':'Dépistage négatif selon les critères du MDQ.'}</p>`;
    const enD=`<p><b>Symptoms endorsed:</b> ${yes}/13 · <b>Same period:</b> ${same?'yes':'no'} · <b>Impairment:</b> ${a[14]===0?'none':a[14]===1?'minor':a[14]===2?'moderate':'serious'}.</p><p>${pos?'<b>Positive screen</b>: psychiatric assessment advised.':'Negative screen by MDQ criteria.'}</p>`;
    return {score:yes,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='raads14'){
    let total=0;const g: Record<string, number> = {Mentalizing:0,Social:0,Sensory:0};
    a.forEach((v: number, i: number) =>{const p=t.values[i][v];total+=p;g[t.items[i].group as string]+=p});
    const fr=`<p><b>Sous-échelles :</b> Mentalisation ${g.Mentalizing}/21 · Anxiété sociale ${g.Social}/12 · Réactivité sensorielle ${g.Sensory}/9</p><p><b>Total :</b> ${total}/42 (seuil ≥14).</p>`;
    const en=`<p><b>Subscales:</b> Mentalizing ${g.Mentalizing}/21 · Social anxiety ${g.Social}/12 · Sensory reactivity ${g.Sensory}/9</p><p><b>Total:</b> ${total}/42 (cut-off ≥14).</p>`;
    return {score:total,detail:lang==='fr'?fr:en};
  }
  if(t.id==='bsl23'){
    let total=0;a.forEach((v: number, i: number) =>total+=t.values[i][v]);const mean=total/23;
    const fr=`<p><b>Score moyen :</b> ${mean.toFixed(2)}/4 (somme ${total}/92). Seuil 1,50 vs autres troubles cliniques ; 0,64 vs témoins sains.</p><p>Items 5, 7, 15, 18 = signaux d'alerte.</p>`;
    const en=`<p><b>Mean score:</b> ${mean.toFixed(2)}/4 (sum ${total}/92). Cut-off 1.50 vs other clinical disorders; 0.64 vs healthy controls.</p><p>Items 5, 7, 15, 18 are red flags.</p>`;
    return {score:Math.round(mean*100)/100,detail:lang==='fr'?fr:en};
  }
  if(t.id==='raads-r'){
    let total=0;const g: Record<string, number> = {};
    a.forEach((v: number, i: number) =>{const p=t.values[i][v];total+=p;const k=t.items[i].group as string;if(k)g[k]=(g[k]||0)+p});
    const names: Record<string,string> = lang==='fr'?{Social:'Social (/117)',Interests:'Intérêts (/42)',Language:'Langage (/21)',Sensory:'Sensori-moteur (/60)'}:{Social:'Social (/117)',Interests:'Interests (/42)',Language:'Language (/21)',Sensory:'Sensory-motor (/60)'};
    const detail=`<p><b>${lang==='fr'?'Sous-scores':'Subscores'} :</b> `+Object.keys(names).map(k=>`${names[k]} : ${g[k]||0}`).join(' · ')+`</p><p>${lang==='fr'?'Total':'Total'} : <b>${total}/240</b>.</p>`;
    return {score:total,detail};
  }
  if(t.id==='cfq11'){
    let bi=0,lik=0;
    a.forEach((v: number, i: number) =>{bi+=t.values[i][v];lik+=v});
    const fr=`<p><b>Score bimodal :</b> ${bi}/11 (seuil de « cas » ≥4). <b>Score Likert :</b> ${lik}/33.</p><p>Repères publiés : bimodal moyen ≈9,1 chez les patients SFC/EM et ≈3,3 en population générale ; Likert moyen ≈24,4 vs ≈14,2.</p>`;
    const enD=`<p><b>Bimodal score:</b> ${bi}/11 (caseness cut-off ≥4). <b>Likert score:</b> ${lik}/33.</p><p>Published means: bimodal ≈9.1 in CFS/ME patients vs ≈3.3 in the community; Likert ≈24.4 vs ≈14.2.</p>`;
    return {score:bi,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='dar5'){
    let total=0;a.forEach((v: number, i: number) =>{total+=t.values[i][v]});
    const fr=`<p><b>Total :</b> ${total}/25. Seuil publié ≥12 : ${total>=12?'<b>colère problématique à évoquer</b>':'sous le seuil'}.</p><p>L'item 4 (envie de frapper) est un signal d'alerte à discuter, même si le total est bas.</p>`;
    const enD=`<p><b>Total:</b> ${total}/25. Published cut-off ≥12: ${total>=12?'<b>problematic anger worth discussing</b>':'below the cut-off'}.</p><p>Item 4 (urge to hit someone) is a warning sign to discuss even if the total is low.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='igds9sf'){
    const total=a.reduce((x: number, y: number) =>x+(y+1),0);
    const very=a.filter((v: number)=>v===4).length;
    const fr=`<p><b>Total :</b> ${total}/45. ${very} item(s) « Très souvent ».</p><p>Seuils publiés : ≥21 (repérage), ≥32 (échantillon clinique chinois, sensibilité 98 %, spécificité 92 %), ≥36 et/ou ≥5 items « Très souvent » (Pontes & Griffiths). Pas de seuil universel.</p>`;
    const enD=`<p><b>Total:</b> ${total}/45. ${very} item(s) rated 'Very often'.</p><p>Published cut-offs: ≥21 (screening), ≥32 (Chinese clinical sample, 98% sensitivity, 92% specificity), ≥36 and/or ≥5 'Very often' items (Pontes & Griffiths). No universal cut-off.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='scs'){
    const total=a.reduce((x: number, y: number) =>x+(y+1),0);
    const mean=total/10;
    const fr=`<p><b>Total :</b> ${total}/40 · <b>moyenne :</b> ${mean.toFixed(1)}/4. Seuil publié ≥24 (80e centile).</p><p>Un score élevé doit être mis en regard de la perte de contrôle et des conséquences réelles.</p>`;
    const enD=`<p><b>Total:</b> ${total}/40 · <b>mean:</b> ${mean.toFixed(1)}/4. Published cut-off ≥24 (80th percentile).</p><p>A high score must be weighed against loss of control and real-life consequences.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='shai'){
    let total=0,ha=0,nc=0;
    a.forEach((v: number, i: number) =>{const p=t.values[i][v];total+=p;if(i<14)ha+=p;else nc+=p});
    const fr=`<p><b>Total :</b> ${total}/54 · <b>Inquiétude santé :</b> ${ha}/42 (items 1–14) · <b>Conséquences négatives :</b> ${nc}/12 (items 15–18).</p><p>Repères publiés : ≥15 au total pour un repérage (étude d'étudiants chinois) ; ≥18 et ≥27 proposés ailleurs. Aucun seuil consensuel.</p>`;
    const enD=`<p><b>Total:</b> ${total}/54 · <b>Health anxiety:</b> ${ha}/42 (items 1–14) · <b>Negative consequences:</b> ${nc}/12 (items 15–18).</p><p>Published guides: ≥15 total for screening (Chinese student study); ≥18 and ≥27 proposed elsewhere. No agreed cut-off.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='cpq'){
    let total=0;a.forEach((v: number, i: number) =>{total+=t.values[i][v]});
    const mean=total/12;
    const fr=`<p><b>Total :</b> ${total}/48 · <b>moyenne :</b> ${mean.toFixed(2)}/4. Items 2 et 8 inversés.</p><p>Seuil de recherche ≥30 pour « perfectionnisme élevé » ; pas de seuil diagnostique validé.</p>`;
    const enD=`<p><b>Total:</b> ${total}/48 · <b>mean:</b> ${mean.toFixed(2)}/4. Items 2 and 8 reversed.</p><p>Research cut-off ≥30 for 'high perfectionism'; no validated diagnostic cut-off.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='pdsssr'){
    let total=0;a.forEach((v: number, i: number) =>{total+=t.values[i][v]});
    const comp=total/7;
    const fr=`<p><b>Total :</b> ${total}/28 · <b>indice :</b> ${comp.toFixed(2)}/4.</p><p>Pas de seuil de dépistage validé pour cette version : les bandes sont indicatives. Une variation de 3 points est considérée comme cliniquement significative.</p>`;
    const enD=`<p><b>Total:</b> ${total}/28 · <b>composite:</b> ${comp.toFixed(2)}/4.</p><p>No validated screening cut-off for this version: bands are indicative. A 3-point change is considered clinically meaningful.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='cuditr'){
    let total=0;a.forEach((v: number, i: number) =>{total+=t.values[i][v]});
    const fr=`<p><b>Total :</b> ${total}/32 (question 8 cotée 0/2/4).</p><p>Seuils officiels : <b>≥8</b> usage dangereux · <b>≥12</b> possible trouble lié au cannabis. ${total>=12?'<b>Avis spécialisé conseillé.</b>':total>=8?'Usage dangereux à discuter.':''}</p>`;
    const enD=`<p><b>Total:</b> ${total}/32 (item 8 scored 0/2/4).</p><p>Official cut-offs: <b>≥8</b> hazardous use · <b>≥12</b> possible cannabis use disorder. ${total>=12?'<b>Specialist advice advised.</b>':total>=8?'Hazardous use worth discussing.':''}</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='mlq'){
    let pres=0,search=0;
    a.forEach((v: number, i: number) =>{const p=t.values[i][v];if([0,3,4,5,8].includes(i))pres+=p;else search+=p});
    const fr=`<p><b>Présence :</b> ${pres}/35 (moyenne publiée ≈23,5) · <b>Recherche :</b> ${search}/35 (moyenne ≈23,1).</p><p>Les deux scores sont indépendants et ne doivent pas être additionnés. Aucun seuil clinique.</p>`;
    const enD=`<p><b>Presence:</b> ${pres}/35 (published mean ≈23.5) · <b>Search:</b> ${search}/35 (mean ≈23.1).</p><p>The two scores are independent and must not be summed. No clinical cut-off.</p>`;
    return {score:pres,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='bfi10'){
    const g: Record<string, number[]> = {E:[0,5],A:[1,6],C:[2,7],N:[3,8],O:[4,9]};
    const m: Record<string, number> = {};
    Object.keys(g).forEach(k=>{m[k]=(t.values[g[k][0]][a[g[k][0]]]+t.values[g[k][1]][a[g[k][1]]])/2});
    const nf: Record<string, string> = lang==='fr'?{E:'Extraversion',A:'Agréabilité',C:'Conscienciosité',N:'Neuroticisme',O:'Ouverture'}:{E:'Extraversion',A:'Agreeableness',C:'Conscientiousness',N:'Neuroticism',O:'Openness'};
    const parts=Object.keys(g).map(k=>`<b>${nf[k]} :</b> ${m[k].toFixed(1)}/5`).join(' · ');
    const fr=`<p>${parts}</p><p>Le score affiché est le neuroticisme. Avec 2 items par trait, ces valeurs sont indicatives ; il n'existe pas de seuil clinique.</p>`;
    const enD=`<p>${parts}</p><p>The displayed score is neuroticism. With 2 items per trait, these values are indicative; there is no clinical cut-off.</p>`;
    return {score:m.N,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='sassv'){
    const total=a.reduce((x: number, y: number) =>x+(y+1),0);
    const fr=`<p><b>Total :</b> ${total}/60. Seuils proposés : <b>≥31</b> (hommes), <b>≥33</b> (femmes) — issus d'adolescents coréens, à interpréter avec prudence chez l'adulte.</p>`;
    const enD=`<p><b>Total:</b> ${total}/60. Proposed cut-offs: <b>≥31</b> (men), <b>≥33</b> (women) — from Korean adolescents, interpret with caution in adults.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='eq40'){
    let total=0;a.forEach((v: number, i: number) =>{total+=t.values[i][v]});
    const fr=`<p><b>Total :</b> ${total}/80. Repères des auteurs : ≤30 = plage AS/HFA ; ≥62 = « super empathique ». Ces plages ne sont pas des diagnostics.</p>`;
    const enD=`<p><b>Total:</b> ${total}/80. Authors' benchmarks: ≤30 = AS/HFA range; ≥62 = 'very high empathy'. These ranges are not diagnoses.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='teiquesf'){
    let total=0;a.forEach((v: number, i: number) =>{total+=t.values[i][v]});
    const mean=total/30;
    const fr=`<p><b>Score global :</b> ${mean.toFixed(2)}/7 (15 items inversés).</p><p>Le TEIQue complet explore 4 facteurs et 15 facettes ; la version courte ne fournit qu'un score global fiable, sans seuil clinique.</p>`;
    const enD=`<p><b>Global score:</b> ${mean.toFixed(2)}/7 (15 reversed items).</p><p>The full TEIQue explores 4 factors and 15 facets; the short form only provides a reliable global score, with no clinical cut-off.</p>`;
    return {score:Math.round(mean*100)/100,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='wleis'){
    let total=0;a.forEach((v: number, i: number) =>{total+=t.values[i][v]});
    const nf=lang==='fr'?['Évaluation de soi','Évaluation d\'autrui','Utilisation de l\'émotion','Régulation de l\'émotion']:['Self-emotion appraisal','Others\' emotion appraisal','Use of emotion','Regulation of emotion'];
    const parts=nf.map((n: string, i: number) =>{let s=0;for(let k=i*4;k<i*4+4;k++)s+=t.values[k][a[k]];return `<b>${n} :</b> ${(s/4).toFixed(2)}/5`}).join(' · ');
    const mean=total/16;
    const fr=`<p><b>Moyenne globale :</b> ${mean.toFixed(2)}/5.</p><p>${parts}</p><p>Auto-perception en contexte professionnel ; aucun seuil clinique.</p>`;
    const enD=`<p><b>Overall mean:</b> ${mean.toFixed(2)}/5.</p><p>${parts}</p><p>Self-perception in a work context; no clinical cut-off.</p>`;
    return {score:Math.round(mean*100)/100,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='crt'){
    let total=0;a.forEach((v: number, i: number) =>{total+=t.values[i][v]});
    const fr=`<p><b>Score :</b> ${total}/3. Bonnes réponses : 5 centimes, 5 minutes, 47 jours.</p><p>La réponse spontanée (10 centimes, 100 minutes, 24 jours) est fausse. Ce score est très sensible à la familiarité avec ces problèmes : ce n'est ni un QI ni un diagnostic.</p>`;
    const enD=`<p><b>Score:</b> ${total}/3. Correct answers: 5 cents, 5 minutes, 47 days.</p><p>The intuitive answers (10 cents, 100 minutes, 24 days) are wrong. This score is highly sensitive to prior familiarity: it is neither an IQ nor a diagnosis.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='ecrr'){
    let anx=0,avo=0;
    for(let i=0;i<18;i++)anx+=t.values[i][a[i]];
    for(let i=18;i<36;i++)avo+=t.values[i][a[i]];
    const A=anx/18,P=avo/18;
    const fr=`<p><b>Anxiété :</b> ${A.toFixed(2)}/7 (moyenne publiée ≈3,56) · <b>Évitement :</b> ${P.toFixed(2)}/7 (≈2,92).</p><p>Le score affiché est l'anxiété. Aucun seuil diagnostique : ce sont des dimensions continues.</p>`;
    const enD=`<p><b>Anxiety:</b> ${A.toFixed(2)}/7 (published mean ≈3.56) · <b>Avoidance:</b> ${P.toFixed(2)}/7 (≈2.92).</p><p>The displayed score is anxiety. No diagnostic cut-off: these are continuous dimensions.</p>`;
    return {score:Math.round(A*100)/100,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='pcs'){
    let total=0;const g: Record<string, number> = {R:0,M:0,H:0};
    a.forEach((v: number, i: number) =>{const p=t.values[i][v];total+=p;if(i>=7&&i<=10)g.R+=p;else if([5,6,12].includes(i))g.M+=p;else g.H+=p});
    const fr=`<p><b>Total :</b> ${total}/52 (seuil ≥30). <b>Rumination :</b> ${g.R}/16 · <b>Amplification :</b> ${g.M}/12 · <b>Impuissance :</b> ${g.H}/24.</p>`;
    const enD=`<p><b>Total:</b> ${total}/52 (cut-off ≥30). <b>Rumination:</b> ${g.R}/16 · <b>Magnification:</b> ${g.M}/12 · <b>Helplessness:</b> ${g.H}/24.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='zbi12'){
    const total=a.reduce((x: number, y: number) =>x+y,0);
    const fr=`<p><b>Total :</b> ${total}/48. Seuil publié ≥17 pour un fardeau significatif ; >20 = fardeau élevé.</p>`;
    const enD=`<p><b>Total:</b> ${total}/48. Published cut-off ≥17 for significant burden; >20 = high burden.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='bsq8'){
    const total=a.reduce((x: number, y: number) =>x+(y+1),0);
    const fr=`<p><b>Total :</b> ${total}/48. Repères informels : &lt;19 peu, 19–25 léger, 26–33 modéré, &gt;33 marqué.</p>`;
    const enD=`<p><b>Total:</b> ${total}/48. Informal guides: &lt;19 low, 19–25 mild, 26–33 moderate, &gt;33 marked.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='csi4'){
    const total=a.reduce((x: number, y: number) =>x+y,0);
    const fr=`<p><b>Total :</b> ${total}/21. Seuil de détresse &lt;13,5. Moyenne publiée ≈16 (ÉT 4,7).</p>`;
    const enD=`<p><b>Total:</b> ${total}/21. Distress cut-off &lt;13.5. Published mean ≈16 (SD 4.7).</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='pbi'){
    const careI=[0,4,5,10,11,16,1,3,13,15,17,23],protI=[7,8,9,12,18,19,22,2,6,14,20,21,24];
    let care=0,prot=0;careI.forEach(i=>care+=t.values[i][a[i]]);protI.forEach(i=>prot+=t.values[i][a[i]]);
    const fr=`<p><b>Soin :</b> ${care}/36 (repères mère 27 / père 24) · <b>Surprotection :</b> ${prot}/39 (repères 13,5 / 12,5).</p><p>Le score affiché est le soin. Ces chiffres décrivent des souvenirs, pas une réalité objective.</p>`;
    const enD=`<p><b>Care:</b> ${care}/36 (benchmarks mother 27 / father 24) · <b>Overprotection:</b> ${prot}/39 (13.5 / 12.5).</p><p>The displayed score is care. These describe memories, not objective reality.</p>`;
    return {score:care,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='scsc'){
    const gr: Record<string, number[]> = {Bienveillance:[4,11,18,22,25],Jugement:[0,7,10,15,20],Humanite:[2,6,9,14],Isolement:[3,12,17,24],PleineConscience:[8,13,16,21],SurIdentification:[1,5,19,23]};
    const nf: Record<string, string> = lang==='fr'?{Bienveillance:'Bienveillance',Jugement:'Jugement',Humanite:'Humanité commune',Isolement:'Isolement',PleineConscience:'Pleine conscience',SurIdentification:'Sur-identification'}:{Bienveillance:'Self-kindness',Jugement:'Self-judgment',Humanite:'Common humanity',Isolement:'Isolation',PleineConscience:'Mindfulness',SurIdentification:'Over-identification'};
    const ms: Record<string, number> = {};Object.keys(gr).forEach(k=>{ms[k]=gr[k].reduce((s: number, i: number) =>s+t.values[i][a[i]],0)/gr[k].length});
    const parts=Object.keys(gr).map(k=>`<b>${nf[k]} :</b> ${ms[k].toFixed(2)}`).join(' · ');
    const mean=Object.keys(gr).reduce((s: number, k: string) =>s+ms[k],0)/6;
    const fr=`<p><b>Score global :</b> ${mean.toFixed(2)}/5.</p><p>${parts}</p>`;
    const enD=`<p><b>Overall score:</b> ${mean.toFixed(2)}/5.</p><p>${parts}</p>`;
    return {score:Math.round(mean*100)/100,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='gq6'){
    let total=0;a.forEach((v: number, i: number) =>{total+=t.values[i][v]});
    const fr=`<p><b>Total :</b> ${total}/42. Repères : 25e percentile 35, médiane 38, 75e percentile 41.</p>`;
    const enD=`<p><b>Total:</b> ${total}/42. Benchmarks: 25th percentile 35, median 38, 75th percentile 41.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='hope'){
    const ag=[1,8,9,11],pa=[0,3,5,7];
    let A=0,P=0;ag.forEach(i=>A+=a[i]+1);pa.forEach(i=>P+=a[i]+1);
    const total=A+P;
    const fr=`<p><b>Total :</b> ${total}/64 · <b>Agentivité :</b> ${A}/32 · <b>Voies :</b> ${P}/32. Les 4 items de remplissage ne sont pas cotés.</p>`;
    const enD=`<p><b>Total:</b> ${total}/64 · <b>Agency:</b> ${A}/32 · <b>Pathways:</b> ${P}/32. The 4 filler items are not scored.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='hfs'){
    const gs: Record<string, number[]> = lang==='fr'?{'Soi':[0,1,2,3,4,5],'Autres':[6,7,8,9,10,11],'Situations':[12,13,14,15,16,17]}:{'Self':[0,1,2,3,4,5],'Others':[6,7,8,9,10,11],'Situations':[12,13,14,15,16,17]};
    const parts=Object.keys(gs).map(k=>{let s=0;gs[k].forEach((i: number)=>s+=t.values[i][a[i]]);return `<b>${k} :</b> ${s}/42`}).join(' · ');
    let tot=0;a.forEach((v: number, i: number) =>tot+=t.values[i][v]);
    const fr=`<p><b>Total :</b> ${tot}/126. ${parts}.</p><p>Repères : 18–54 peu pardonneur, 55–89 intermédiaire, 90–126 pardonneur.</p>`;
    const enD=`<p><b>Total:</b> ${tot}/126. ${parts}.</p><p>Bands: 18–54 usually unforgiving, 55–89 intermediate, 90–126 usually forgiving.</p>`;
    return {score:tot,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='eds21'){
    let total=0;a.forEach((v: number) =>total+=v+1);
    const gs=[[0,7,14],[1,8,15],[2,9,16],[3,10,17],[4,11,18],[5,12,19],[6,13,20]];
    const ns=lang==='fr'?['Sevrage','Continuation','Tolérance','Perte de contrôle','Réduction des autres activités','Temps','Intention']:['Withdrawal','Continuance','Tolerance','Lack of control','Reduced other activities','Time','Intention'];
    let dep=0,sym=0;const bits=gs.map((g: number[], idx: number) =>{let s=0;g.forEach((k: number)=>s+=a[k]+1);if(s>=15)dep++;else if(s>=7)sym++;return `<b>${ns[idx]} :</b> ${s}/18`}).join(' · ');
    const fr=`<p><b>Total :</b> ${total}/126.</p><p>${bits}</p><p>${dep} sous-échelle(s) en plage de dépendance, ${sym} en plage symptomatique.</p>`;
    const enD=`<p><b>Total:</b> ${total}/126.</p><p>${bits}</p><p>${dep} subscale(s) in the dependent range, ${sym} in the symptomatic range.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='pps'){
    const total=a.reduce((x: number, y: number) =>x+(y+1),0);
    const fr=`<p><b>Total :</b> ${total}/60 (échantillon clinique ≈49). Pas de seuil diagnostique.</p>`;
    const enD=`<p><b>Total:</b> ${total}/60 (clinical sample ≈49). No diagnostic cut-off.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='indecision'){
    let total=0;a.forEach((v: number, i: number) =>total+=t.values[i][v]);
    const fr=`<p><b>Total :</b> ${total}/75 (moyenne = ${(total/15).toFixed(2)}/5). Pas de seuil clinique publié.</p>`;
    const enD=`<p><b>Total:</b> ${total}/75 (mean = ${(total/15).toFixed(2)}/5). No published clinical cut-off.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='sir'){
    let total=0;a.forEach((v: number, i: number) =>total+=t.values[i][v]);
    const gr: Record<string, number[]> = {"Encombrement":[0,2,4,7,9,11,14,19,21],"Jeter":[3,5,6,12,16,18,22],"Acquisition":[1,8,10,13,15,17,20]};
    const names: Record<string, string> = lang==='fr'?{Encombrement:'Encombrement',Jeter:'Jeter',Acquisition:'Acquisition'}:{Encombrement:'Clutter',Jeter:'Discarding',Acquisition:'Acquisition'};
    const parts=Object.keys(gr).map(k=>{let s=0;gr[k].forEach((i: number)=>s+=t.values[i][a[i]]);return `<b>${names[k]} :</b> ${s}`}).join(' · ');
    const fr=`<p><b>Total :</b> ${total}/92 (seuil ≥41). ${parts}.</p>`;
    const enD=`<p><b>Total:</b> ${total}/92 (cut-off ≥41). ${parts}.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='bpaq'){
    let total=0;a.forEach((v: number, i: number) =>total+=t.values[i][v]);
    const gr: Record<string, number[]> = {Phys:[1,4,7,10,12,15,21,24,28],Verbal:[3,5,13,20,26],Colere:[0,8,11,17,18,22,27],Hostilite:[2,6,9,14,16,19,23,25]};
    const names: Record<string, string> = lang==='fr'?{Phys:'Agressivité physique',Verbal:'Agressivité verbale',Colere:'Colère',Hostilite:'Hostilité'}:{Phys:'Physical aggression',Verbal:'Verbal aggression',Colere:'Anger',Hostilite:'Hostility'};
    const parts=Object.keys(gr).map(k=>{let s=0;gr[k].forEach((i: number)=>s+=t.values[i][a[i]]);return `<b>${names[k]} :</b> ${s}`}).join(' · ');
    const fr=`<p><b>Total :</b> ${total}/145. ${parts}.</p><p>Pas de seuil diagnostique.</p>`;
    const enD=`<p><b>Total:</b> ${total}/145. ${parts}.</p><p>No diagnostic cut-off.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  if(t.id==='tai'){
    let total=0;a.forEach((v: number, i: number) =>total+=t.values[i][v]);
    let w=0,e=0;[2,3,4,5,6,13,16,19].forEach(i=>w+=t.values[i][a[i]]);[1,7,8,9,10,14,15,17].forEach(i=>e+=t.values[i][a[i]]);
    const fr=`<p><b>Total :</b> ${total}/80 · <b>Inquiétude :</b> ${w}/32 · <b>Émotionnalité :</b> ${e}/32.</p>`;
    const enD=`<p><b>Total:</b> ${total}/80 · <b>Worry:</b> ${w}/32 · <b>Emotionality:</b> ${e}/32.</p>`;
    return {score:total,detail:lang==='fr'?fr:enD};
  }
  let total=0;a.forEach((v: number, i: number) =>total+=t.values[i][v]);
  return {score:total,detail:`<p>${lang==='fr'?'Total':'Total'} : <b>${total}/${t.max}</b>.</p>`};
}
