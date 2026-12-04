(function () {
  "use strict";

  const accountStorageKey="lifelink_local_accounts";
  const legacyAccountStorageKey="lifelink_local_account";
  const sessionStorageKey="lifelink_local_session";
  const donorStorageKey="lifelink_registered_donors";
  const legacyDonorStorageKey="lifelink_new_donor";
  const maxLocalProfiles=15;

  function getAccounts(){
    const saved=localStorage.getItem(accountStorageKey);
    if(saved!==null){
      const accounts=JSON.parse(saved);
      if(!Array.isArray(accounts))throw new Error("Saved local accounts are invalid.");
      return accounts;
    }
    const legacy=localStorage.getItem(legacyAccountStorageKey);
    if(!legacy)return [];
    const account=JSON.parse(legacy);
    if(!account||typeof account.email!=="string")throw new Error("Saved local account data is invalid.");
    localStorage.setItem(accountStorageKey,JSON.stringify([account]));
    localStorage.removeItem(legacyAccountStorageKey);
    return [account];
  }

  function saveAccounts(accounts){
    if(accounts.length>maxLocalProfiles)throw new Error(`This browser supports up to ${maxLocalProfiles} local profiles.`);
    localStorage.setItem(accountStorageKey,JSON.stringify(accounts));
  }

  function findAccount(email){
    const normalized=String(email||"").trim().toLowerCase();
    return getAccounts().find(account=>String(account.email||"").toLowerCase()===normalized)||null;
  }

  function createAccount(account){
    const accounts=getAccounts();
    if(accounts.some(saved=>String(saved.email||"").toLowerCase()===account.email.toLowerCase())){
      throw new Error("A local account already uses this email. Switch to sign in.");
    }
    if(accounts.length>=maxLocalProfiles){
      throw new Error(`You can save up to ${maxLocalProfiles} profiles in this browser. Sign in to an existing profile.`);
    }
    accounts.push(account);
    saveAccounts(accounts);
  }

  function updateAccount(account){
    const accounts=getAccounts();
    const index=accounts.findIndex(saved=>String(saved.email||"").toLowerCase()===account.email.toLowerCase());
    if(index<0)throw new Error("The local account could not be found.");
    accounts[index]=account;
    saveAccounts(accounts);
  }

  function getSession(){
    const saved=sessionStorage.getItem(sessionStorageKey)||localStorage.getItem(sessionStorageKey);
    return JSON.parse(saved||"null");
  }

  function getCurrentAccount(){
    const session=getSession();
    if(session&&session.guest){
      const profile=session.profile&&typeof session.profile==="object"?session.profile:{};
      return {
        name:typeof profile.name==="string"&&profile.name.trim()?profile.name:"Guest visitor",
        email:typeof profile.email==="string"?profile.email:"",
        mobile:typeof profile.mobile==="string"?profile.mobile:"",
        isGuest:true
      };
    }
    return session&&session.email?findAccount(session.email):null;
  }

  function startSession(email){
    sessionStorage.removeItem(sessionStorageKey);
    localStorage.setItem(sessionStorageKey,JSON.stringify({email:String(email).toLowerCase(),signedInAt:new Date().toISOString()}));
  }

  function startGuestSession(profile){
    localStorage.removeItem(sessionStorageKey);
    sessionStorage.setItem(sessionStorageKey,JSON.stringify({
      guest:true,
      profile:{
        name:String(profile.name||"").trim(),
        email:String(profile.email||"").trim(),
        mobile:String(profile.mobile||"").trim()
      },
      signedInAt:new Date().toISOString()
    }));
  }

  function isAuthenticated(){
    const session=getSession();
    if(session&&session.guest)return Boolean(session.signedInAt);
    const account=getCurrentAccount();
    return Boolean(account&&typeof account.name==="string"&&account.name.trim()&&session&&session.signedInAt);
  }

  function getDonorProfiles(){
    const saved=localStorage.getItem(donorStorageKey);
    if(saved!==null){
      const profiles=JSON.parse(saved);
      if(!Array.isArray(profiles))throw new Error("Saved donor profiles are invalid.");
      return profiles;
    }
    const legacy=localStorage.getItem(legacyDonorStorageKey);
    if(!legacy)return [];
    const profile=JSON.parse(legacy);
    if(!profile||typeof profile!=="object")throw new Error("Saved donor profile is invalid.");
    localStorage.setItem(donorStorageKey,JSON.stringify([profile]));
    localStorage.removeItem(legacyDonorStorageKey);
    return [profile];
  }

  function findDonorProfileByPhone(phone){
    const normalized=String(phone||"").replace(/\D/g,"");
    return getDonorProfiles().find(profile=>String(profile.phone||"").replace(/\D/g,"")===normalized)||null;
  }

  function saveDonorProfile(profile){
    const profiles=getDonorProfiles();
    const normalized=String(profile.phone||"").replace(/\D/g,"");
    const index=profiles.findIndex(saved=>String(saved.phone||"").replace(/\D/g,"")===normalized);
    if(index<0&&profiles.length>=maxLocalProfiles){
      throw new Error(`This browser supports up to ${maxLocalProfiles} local donor profiles.`);
    }
    if(index<0)profiles.push(profile);
    else profiles[index]=profile;
    localStorage.setItem(donorStorageKey,JSON.stringify(profiles));
  }

  window.LifeLinkAuth={
    maxLocalProfiles,getAccounts,findAccount,createAccount,updateAccount,getCurrentAccount,
    startSession,startGuestSession,isAuthenticated,getDonorProfiles,findDonorProfileByPhone,saveDonorProfile
  };

  const pages = {
    "index.html":"Home","find-donor.html":"Find Donor","blood-banks.html":"Blood Banks",
    "request-blood.html":"Request Blood","become-donor.html":"Become a Donor",
    "dashboard.html":"Dashboard","guide.html":"Guide","login.html":"Login"
  };
  const fileName = location.pathname.split("/").pop() || "index.html";
  if(fileName!=="login.html"){
    let authenticated=false;
    try{
      authenticated=window.LifeLinkAuth.isAuthenticated();
    }catch{
      authenticated=false;
    }
    if(!authenticated){
      document.documentElement.style.visibility="hidden";
      const basePath=new URL(".",location.href).pathname;
      const requestedPath=location.pathname.startsWith(basePath)?location.pathname.slice(basePath.length):"";
      const requestedUrl=requestedPath+location.search+location.hash;
      location.replace("login.html?next="+encodeURIComponent(requestedUrl||"index.html"));
      return;
    }
  }

  const icon = (name) => {
    const icons={
      drop:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M12 2S5.5 9.2 5.5 14.5a6.5 6.5 0 0013 0C18.5 9.2 12 2 12 2z" fill="currentColor"/><path d="M9.5 16c.4 1.4 1.3 2.1 2.8 2.3" stroke="white" stroke-width="1.5" stroke-linecap="round"/></svg>',
      phone:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true"><path d="M7 3H4.5A1.5 1.5 0 003 4.5C3 13.06 9.94 20 18.5 20a1.5 1.5 0 001.5-1.5V16l-4-1-1.1 2.1A12 12 0 017 10.1L9 9 8 5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
      pin:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1116 0z" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.5" stroke="currentColor" stroke-width="1.8"/></svg>',
      menu:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      moon:'<svg viewBox="0 0 24 24" width="19" height="19" fill="none"><path d="M20 15.1A8.5 8.5 0 018.9 4a8.5 8.5 0 1011.1 11.1z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
      sun:'<svg viewBox="0 0 24 24" width="19" height="19" fill="none"><circle cx="12" cy="12" r="3.5" stroke="currentColor" stroke-width="1.8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
    };
    return icons[name]||"";
  };

  const translations={
    te:{
      "Home":"హోమ్","Find Donor":"దాతను కనుగొనండి","Blood Banks":"రక్త కేంద్రాలు","Request Blood":"రక్తం కోరండి","Become a Donor":"దాతగా నమోదు","Dashboard":"డ్యాష్‌బోర్డ్","Guide":"మార్గదర్శి",
      "Find a donor":"దాతను కనుగొనండి","Blood banks":"రక్త కేంద్రాలు","Request blood":"రక్తం కోరండి","Become a donor":"దాతగా నమోదు","Safety guide":"భద్రతా మార్గదర్శి","Explore":"అన్వేషించండి","Community":"సమాజం","Emergency":"అత్యవసరం","Emergency steps":"అత్యవసర చర్యలు","Call 108":"108కు కాల్ చేయండి","Call 112":"112కు కాల్ చేయండి",
      "Emergency blood network":"అత్యవసర రక్తదాన నెట్‌వర్క్","Every drop counts. Find a donor in seconds.":"ప్రతి రక్తపు చుక్క విలువైనది. క్షణాల్లో దాతను కనుగొనండి.","Connect with compatible blood donors, trusted blood banks and urgent-request support—clearly, calmly and quickly.":"అనుకూల రక్తదాతలు, నమ్మకమైన రక్త కేంద్రాలు మరియు అత్యవసర సహాయాన్ని సులభంగా, ప్రశాంతంగా, వేగంగా పొందండి.","I Need Blood":"నాకు రక్తం కావాలి","I Want to Donate":"నేను రక్తదానం చేయాలనుకుంటున్నాను","Trusted by communities across 12 Indian cities":"భారతదేశంలోని 12 నగరాల ప్రజల విశ్వాసం పొందింది",
      "Life-threatening emergency?":"ప్రాణాపాయ అత్యవసర పరిస్థితా?","Call 108 Ambulance":"108 అంబులెన్స్‌కు కాల్ చేయండి","Blood group":"రక్త వర్గం","All groups":"అన్ని వర్గాలు","City":"నగరం","Urgency":"అత్యవసరం","Critical <2h":"అత్యంత అత్యవసరం <2 గంటలు","Urgent <24h":"అత్యవసరం <24 గంటలు","Planned":"ముందస్తు ప్రణాళిక","Search donors":"దాతలను వెతకండి",
      "How it works":"ఇది ఎలా పనిచేస్తుంది","From emergency to action in four clear steps":"అత్యవసరం నుంచి సహాయం వరకు నాలుగు సులభమైన దశలు","Share the need":"అవసరాన్ని తెలియజేయండి","Choose blood group, location and urgency.":"రక్త వర్గం, ప్రదేశం మరియు అత్యవసరతను ఎంచుకోండి.","See matches":"సరిపోలిన వారిని చూడండి","Review compatible donors and nearby blood banks.":"అనుకూల దాతలు మరియు సమీప రక్త కేంద్రాలను చూడండి.","Make contact":"సంప్రదించండి","Call, share a WhatsApp message or alert donors.":"కాల్ చేయండి, WhatsApp సందేశం పంపండి లేదా దాతలకు సమాచారం ఇవ్వండి.","Confirm safely":"సురక్షితంగా నిర్ధారించండి","Verify with the licensed hospital or blood bank.":"అధీకృత ఆసుపత్రి లేదా రక్త కేంద్రంతో నిర్ధారించండి.",
      "Donors registered":"నమోదైన దాతలు","Lives supported":"సహాయం పొందిన ప్రాణాలు","Cities connected":"అనుసంధానమైన నగరాలు","Available now":"ఇప్పుడే అందుబాటులో","Featured donors ready to respond":"సహాయానికి సిద్ధంగా ఉన్న దాతలు","View donor":"దాత వివరాలు","Blood compatibility":"రక్త అనుకూలత","Explore who can donate to whom":"ఎవరు ఎవరికీ రక్తదానం చేయవచ్చో తెలుసుకోండి","Select a blood group to see donation and receiving matches.":"దానం మరియు స్వీకరణ సరిపోలికలను చూడటానికి రక్త వర్గాన్ని ఎంచుకోండి.",
      "Nearby stock, clearly displayed":"సమీప రక్త నిల్వల వివరాలు","Explore all blood banks":"అన్ని రక్త కేంద్రాలను చూడండి","Community stories":"సమాజ కథలు","Care travels in circles":"సహాయం అందరికీ చేరుతుంది","Myths vs facts":"అపోహలు మరియు నిజాలు","Clear information saves time":"సరైన సమాచారం సమయాన్ని ఆదా చేస్తుంది","MYTH":"అపోహ","FACT":"నిజం","Only family members can donate blood.":"కుటుంబ సభ్యులే రక్తదానం చేయగలరు.","Eligible voluntary donors from the community may donate if accepted after screening and crossmatch.":"పరీక్షలు మరియు క్రాస్‌మ్యాచ్ తర్వాత అర్హత పొందిన స్వచ్ఛంద దాతలు రక్తదానం చేయవచ్చు.","Donating makes you permanently weak.":"రక్తదానం చేస్తే శాశ్వతంగా బలహీనపడతారు.","For eligible people, normal recovery is supported by rest and fluids; health staff give component-specific guidance.":"అర్హులైన వారికి విశ్రాంతి, ద్రవాలు సాధారణ కోలుకోవడానికి సహాయపడతాయి; ఆరోగ్య సిబ్బంది సూచనలు ఇస్తారు.",
      "Frequently asked":"తరచుగా అడిగే ప్రశ్నలు","Questions, answered plainly":"మీ ప్రశ్నలకు సరళమైన సమాధానాలు","Is NARY LifeLink an emergency medical service?":"NARY LifeLink అత్యవసర వైద్య సేవా?","No. NARY LifeLink is a demo information and coordination portal. For immediate danger call 108 or 112 and follow hospital instructions.":"కాదు. NARY LifeLink సమాచార మరియు సమన్వయ డెమో పోర్టల్ మాత్రమే. తక్షణ ప్రమాదంలో 108 లేదా 112కు కాల్ చేసి ఆసుపత్రి సూచనలు పాటించండి.","Are the people and phone numbers real?":"ఇక్కడి వ్యక్తులు, ఫోన్ నంబర్లు నిజమైనవా?","No. This entire website uses obviously fictional demo data. Phone numbers follow a 90000 00000-style pattern and must not be used to contact real people.":"కాదు. ఈ వెబ్‌సైట్‌లోని వివరాలన్నీ కల్పిత డెమో సమాచారం. ఫోన్ నంబర్లు 90000 00000 తరహాలో ఉంటాయి; నిజమైన వ్యక్తులను సంప్రదించడానికి వీటిని ఉపయోగించవద్దు.","Can I reserve blood directly from this site?":"ఈ వెబ్‌సైట్‌లో నేరుగా రక్తాన్ని రిజర్వ్ చేయవచ్చా?","No. This demo cannot reserve or issue blood. Always confirm availability and replacement requirements with the hospital or licensed blood bank.":"కాదు. ఈ డెమో ద్వారా రక్తాన్ని రిజర్వ్ చేయడం లేదా జారీ చేయడం సాధ్యం కాదు. లభ్యత మరియు దాత అవసరాలను ఆసుపత్రి లేదా అధీకృత రక్త కేంద్రంతో నిర్ధారించండి.","How is donor eligibility calculated?":"దాత అర్హతను ఎలా నిర్ణయిస్తారు?","The demo considers age, weight, blood group, recent donation date and health checklist responses. Final eligibility is determined by a qualified blood bank.":"ఈ డెమో వయస్సు, బరువు, రక్త వర్గం, ఇటీవలి దానం తేదీ మరియు ఆరోగ్య వివరాలను పరిగణిస్తుంది. తుది అర్హతను అర్హత కలిగిన రక్త కేంద్రం నిర్ణయిస్తుంది.","How often can a person donate whole blood?":"ఎంత తరచుగా సంపూర్ణ రక్తదానం చేయవచ్చు?","For healthy adults, a common whole-blood interval is at least 12 weeks (three months) for men and 16 weeks (four months) for women, subject to local policies.":"ఆరోగ్యవంతులైన పెద్దలకు సాధారణంగా పురుషులకు కనీసం 12 వారాలు, మహిళలకు 16 వారాల విరామం సూచిస్తారు. స్థానిక నియమాలు మారవచ్చు.","What does compatible donor mean?":"అనుకూల దాత అంటే ఏమిటి?","Compatibility depends on blood group and component. The chart on the guide page summarizes common transfusion matches; clinicians make the final call.":"అనుకూలత రక్త వర్గం మరియు భాగంపై ఆధారపడి ఉంటుంది. మార్గదర్శి పట్టిక సాధారణ సరిపోలికలను చూపుతుంది; తుది నిర్ణయం వైద్యులదే.",
      "One request can bring the right people together.":"ఒక అభ్యర్థన సరైన వ్యక్తులను కలుపుతుంది.","Start with the need, then verify every match with the hospital or licensed blood bank.":"అవసరాన్ని తెలియజేసి, ప్రతి సరిపోలికను ఆసుపత్రి లేదా అధీకృత రక్త కేంద్రంతో నిర్ధారించండి.","Create emergency request":"అత్యవసర అభ్యర్థన చేయండి","Register as donor":"దాతగా నమోదు చేసుకోండి","Not a substitute for medical advice. Verify all blood requirements with a licensed hospital.":"ఇది వైద్య సలహాకు ప్రత్యామ్నాయం కాదు. రక్త అవసరాలను అధీకృత ఆసుపత్రితో నిర్ధారించండి.","Language changed.":"భాష మార్చబడింది.",
      "Donor search":"దాత శోధన","Find compatible help nearby.":"సమీపంలో అనుకూల సహాయాన్ని కనుగొనండి.","Search by blood group and location. All profiles are fictional demo records.":"రక్త వర్గం మరియు ప్రదేశం ఆధారంగా వెతకండి. అన్ని ప్రొఫైళ్లు కల్పిత డెమో వివరాలు.","City / area":"నగరం / ప్రాంతం","Availability":"లభ్యత","Any":"ఏదైనా","This week":"ఈ వారం","Unavailable":"అందుబాటులో లేదు","Gender":"లింగం","Male":"పురుషుడు","Female":"మహిళ","Live search name, area or blood group":"పేరు, ప్రాంతం లేదా రక్త వర్గంతో వెతకండి","Sort":"క్రమబద్ధీకరణ","Nearest":"సమీపంలో","Recently active":"ఇటీవల చురుకుగా ఉన్నవారు","Most donations":"అత్యధిక దానాలు","Toggle list view":"జాబితా వీక్షణకు మార్చండి","matches":"సరిపోలికలు","Eligibility ≥90 days is shown as an indicator only":"90 రోజులకు పైబడిన అర్హత సూచిక మాత్రమే","Choose a blood group to see compatible donor groups.":"అనుకూల దాతల వర్గాలను చూడటానికి రక్త వర్గాన్ని ఎంచుకోండి.","No donors match these filters":"ఈ ఫిల్టర్లకు దాతలు సరిపోలలేదు","Try a wider distance or a nearby city.":"దూరాన్ని పెంచండి లేదా సమీప నగరాన్ని ప్రయత్నించండి.","Reveal contact":"సంప్రదింపు వివరాలు చూపించు","Directions":"దిశలు",
      "Blood bank network":"రక్త కేంద్రాల నెట్‌వర్క్","Know where to ask next.":"తర్వాత ఎక్కడ సంప్రదించాలో తెలుసుకోండి.","Compare demo stock levels and opening status across 25 fictional blood centres.":"25 కల్పిత రక్త కేంద్రాల డెమో నిల్వలు మరియు తెరిచి ఉన్న స్థితిని పోల్చండి.","All cities":"అన్ని నగరాలు","Component":"రక్త భాగం","Whole blood":"సంపూర్ణ రక్తం","Platelets":"ప్లేట్‌లెట్లు","Plasma":"ప్లాస్మా","RBC":"ఎర్ర రక్త కణాలు","Status":"స్థితి","Any status":"ఏదైనా స్థితి","Open now":"ఇప్పుడు తెరిచి ఉంది","Map view":"మ్యాప్ వీక్షణ","List view":"జాబితా వీక్షణ","banks":"రక్త కేంద్రాలు","Stock is fictional and not for real use":"నిల్వల సమాచారం కల్పితం; వాస్తవ వినియోగానికి కాదు","View details":"వివరాలు చూడండి","Blood stock":"రక్త నిల్వలు","Closed":"మూసివేసింది","Scheduled hours":"నిర్దిష్ట సమయాలు",
      "Emergency request":"అత్యవసర అభ్యర్థన","A clear request can move help faster.":"స్పష్టమైన అభ్యర్థన సహాయాన్ని వేగవంతం చేస్తుంది.","Complete the four steps. This demo saves locally and does not contact real people or hospitals.":"నాలుగు దశలను పూర్తి చేయండి. ఈ డెమో వివరాలు మీ పరికరంలోనే భద్రపరుస్తుంది; నిజమైన వ్యక్తులు లేదా ఆసుపత్రులను సంప్రదించదు.","Patient":"రోగి","Requirement":"అవసరం","Hospital":"ఆసుపత్రి","Review":"సమీక్ష","Patient details":"రోగి వివరాలు","Patient name":"రోగి పేరు","Age":"వయస్సు","Attendant name":"సహాయకుడి పేరు","Blood requirement":"రక్త అవసరం","Select":"ఎంచుకోండి","Units":"యూనిట్లు","Hospital & location":"ఆసుపత్రి మరియు ప్రదేశం","Hospital name":"ఆసుపత్రి పేరు","Area / address":"ప్రాంతం / చిరునామా","Contact & review":"సంప్రదింపు మరియు సమీక్ష","Attendant phone":"సహాయకుడి ఫోన్","Email (optional)":"ఈమెయిల్ (ఐచ్ఛికం)","Additional details":"అదనపు వివరాలు","Back":"వెనుకకు","Continue":"కొనసాగించండి","Submit request":"అభ్యర్థన పంపండి","Request submitted":"అభ్యర్థన పంపబడింది","Matched donors":"సరిపోలిన దాతలు","Blood banks with stock":"నిల్వ ఉన్న రక్త కేంద్రాలు","Share update":"వివరాలను పంచుకోండి","Copy message":"సందేశాన్ని కాపీ చేయండి","Urgent request feed":"అత్యవసర అభ్యర్థనలు",
      "Donor registration":"దాత నమోదు","Turn readiness into relief.":"సిద్ధతను సహాయంగా మార్చండి.","Check basic criteria, register a fictional profile and generate a printable donor card.":"ప్రాథమిక ప్రమాణాలను పరిశీలించి, కల్పిత ప్రొఫైల్ నమోదు చేసి, ముద్రించదగిన దాత కార్డును సృష్టించండి.","Your details":"మీ వివరాలు","Full name":"పూర్తి పేరు","Weight (kg)":"బరువు (కిలోలు)","Phone":"ఫోన్","Last donation":"చివరి రక్తదానం","Quick health check":"త్వరిత ఆరోగ్య తనిఖీ","Feeling well today":"ఈ రోజు ఆరోగ్యంగా ఉన్నాను","No recent infection":"ఇటీవల ఇన్ఫెక్షన్ లేదు","No disqualifying medication":"అనర్హత కలిగించే మందులు వాడటం లేదు","Register & create card":"నమోదు చేసి కార్డు సృష్టించండి","Eligibility preview":"అర్హత ప్రివ్యూ","Complete the form to check common demo criteria.":"సాధారణ డెమో ప్రమాణాలను చూడటానికి ఫారమ్‌ను పూర్తి చేయండి.","Potentially eligible in the demo":"డెమోలో ప్రాథమికంగా అర్హులు","Needs review before donating":"రక్తదానానికి ముందు సమీక్ష అవసరం","Print / save donor card":"దాత కార్డును ముద్రించండి / భద్రపరచండి",
      "Donation readiness, in one place.":"రక్తదానానికి సిద్ధత, ఒకే చోట.","Your local demo dashboard. Login details are not sent anywhere.":"మీ స్థానిక డెమో డ్యాష్‌బోర్డ్. లాగిన్ వివరాలు ఎక్కడికీ పంపబడవు.","Demo login":"డెమో లాగిన్","Name":"పేరు","10-digit phone":"10 అంకెల ఫోన్ నంబర్","Open dashboard":"డ్యాష్‌బోర్డ్ తెరవండి","Donor profile":"దాత ప్రొఫైల్","Donation activity":"రక్తదాన కార్యకలాపాలు","Donation history":"రక్తదాన చరిత్ర","Next eligibility":"తదుపరి అర్హత","Based on a demo 90-day interval":"డెమో 90 రోజుల విరామం ఆధారంగా","Achievements":"విజయాలు","First Drop":"మొదటి చుక్క","Life Saver":"ప్రాణదాత","Notifications":"సూచనలు","My blood requests":"నా రక్త అభ్యర్థనలు","No local requests yet.":"ఇంకా స్థానిక అభ్యర్థనలు లేవు.",
      "Safety & education":"భద్రత మరియు అవగాహన","Prepare clearly. Act calmly.":"స్పష్టంగా సిద్ధమవ్వండి. ప్రశాంతంగా చర్య తీసుకోండి.","Practical guidance for emergencies, donation and blood components. This is not medical advice.":"అత్యవసర పరిస్థితులు, రక్తదానం మరియు రక్త భాగాలపై ఆచరణాత్మక మార్గదర్శకం. ఇది వైద్య సలహా కాదు.","Compatibility":"అనుకూలత","Who can donate":"ఎవరు రక్తదానం చేయవచ్చు","Before & after":"ముందు మరియు తరువాత","Scenarios":"పరిస్థితులు","Components":"రక్త భాగాలు","FAQ":"తరచుగా అడిగే ప్రశ్నలు","Emergency steps: first minutes matter":"అత్యవసర చర్యలు: మొదటి నిమిషాలు ముఖ్యం","Call for help":"సహాయం కోసం కాల్ చేయండి","Prepare information":"సమాచారాన్ని సిద్ధం చేయండి","Contact the hospital":"ఆసుపత్రిని సంప్రదించండి","Blood group compatibility":"రక్త వర్గ అనుకూలత","Who can and cannot donate":"ఎవరు రక్తదానం చేయవచ్చు, చేయకూడదు","Before, during and after donation":"రక్తదానానికి ముందు, సమయంలో మరియు తరువాత","Emergency scenarios":"అత్యవసర పరిస్థితులు","Blood components and shelf life":"రక్త భాగాలు మరియు నిల్వ కాలం","Universal red-cell donor":"సార్వత్రిక ఎర్ర రక్త కణ దాత","Universal red-cell recipient":"సార్వత్రిక ఎర్ర రక్త కణ గ్రహీత",      "A calm, connected emergency blood portal for finding help, coordinating donors and learning safely.":"సహాయం పొందడానికి, దాతలను సమన్వయం చేయడానికి మరియు సురక్షితంగా తెలుసుకోవడానికి ప్రశాంతమైన, అనుసంధానమైన అత్యవసర రక్త పోర్టల్.","Blood recipient":"రక్తం పొందిన వ్యక్తి","Hospital physician":"ఆసుపత్రి వైద్యుడు","Regular donor":"నిత్య రక్తదాత","A volunteer reached our family within twenty minutes. The clear status updates helped us stay calm during a terrifying night.":"ఇరవై నిమిషాల్లో ఒక స్వచ్ఛంద సేవకుడు మా కుటుంబాన్ని సంప్రదించారు. స్పష్టమైన స్థితి సమాచారం కష్ట సమయంలో ప్రశాంతంగా ఉండేందుకు సహాయపడింది.","NARY LifeLink makes emergency coordination easier by bringing available donors, stock levels and hospital details into one place.":"అందుబాటులో ఉన్న దాతలు, రక్త నిల్వలు మరియు ఆసుపత్రి వివరాలను ఒకేచోట అందించడం ద్వారా NARY LifeLink అత్యవసర సమన్వయాన్ని సులభతరం చేస్తుంది.","The eligibility reminder and simple request process gave me the confidence to donate regularly.":"అర్హత గుర్తుచూపు మరియు సులభమైన అభ్యర్థన ప్రక్రియ నాకు క్రమం తప్పకుండా రక్తదానం చేసే ధైర్యాన్ని ఇచ్చాయి.","e.g. Hyderabad":"ఉదా. హైదరాబాద్","Safety disclaimer:":"భద్రతా నిరాకరణ:"
    },
    hi:{
      "Home":"होम","Find Donor":"दाता खोजें","Blood Banks":"ब्लड बैंक","Request Blood":"रक्त का अनुरोध","Become a Donor":"दाता बनें","Dashboard":"डैशबोर्ड","Guide":"मार्गदर्शिका",
      "Find a donor":"दाता खोजें","Blood banks":"ब्लड बैंक","Request blood":"रक्त का अनुरोध","Become a donor":"दाता बनें","Safety guide":"सुरक्षा मार्गदर्शिका","Explore":"देखें","Community":"समुदाय","Emergency":"आपातकाल","Emergency steps":"आपातकालीन कदम","Call 108":"108 पर कॉल करें","Call 112":"112 पर कॉल करें",
      "Emergency blood network":"आपातकालीन रक्त नेटवर्क","Every drop counts. Find a donor in seconds.":"हर बूंद कीमती है। सेकंडों में दाता खोजें।","Connect with compatible blood donors, trusted blood banks and urgent-request support—clearly, calmly and quickly.":"उपयुक्त रक्तदाताओं, भरोसेमंद ब्लड बैंकों और आपातकालीन सहायता से सरलता और तेजी से जुड़ें।","I Need Blood":"मुझे रक्त चाहिए","I Want to Donate":"मैं रक्तदान करना चाहता/चाहती हूं","Trusted by communities across 12 Indian cities":"भारत के 12 शहरों के समुदायों का भरोसा",
      "Life-threatening emergency?":"क्या जानलेवा आपातस्थिति है?","Call 108 Ambulance":"108 एम्बुलेंस पर कॉल करें","Blood group":"रक्त समूह","All groups":"सभी समूह","City":"शहर","Urgency":"तात्कालिकता","Critical <2h":"गंभीर <2 घंटे","Urgent <24h":"तत्काल <24 घंटे","Planned":"नियोजित","Search donors":"दाता खोजें",
      "How it works":"यह कैसे काम करता है","From emergency to action in four clear steps":"आपातस्थिति से सहायता तक चार आसान कदम","Share the need":"ज़रूरत बताएं","Choose blood group, location and urgency.":"रक्त समूह, स्थान और तात्कालिकता चुनें।","See matches":"मेल देखें","Review compatible donors and nearby blood banks.":"उपयुक्त दाताओं और नज़दीकी ब्लड बैंकों को देखें।","Make contact":"संपर्क करें","Call, share a WhatsApp message or alert donors.":"कॉल करें, WhatsApp संदेश भेजें या दाताओं को सूचना दें।","Confirm safely":"सुरक्षित रूप से पुष्टि करें","Verify with the licensed hospital or blood bank.":"लाइसेंस प्राप्त अस्पताल या ब्लड बैंक से पुष्टि करें।",
      "Donors registered":"पंजीकृत दाता","Lives supported":"सहायता प्राप्त जीवन","Cities connected":"जुड़े हुए शहर","Available now":"अभी उपलब्ध","Featured donors ready to respond":"मदद के लिए तैयार दाता","View donor":"दाता देखें","Blood compatibility":"रक्त अनुकूलता","Explore who can donate to whom":"जानें कि कौन किसे रक्तदान कर सकता है","Select a blood group to see donation and receiving matches.":"दान और प्राप्ति के मेल देखने के लिए रक्त समूह चुनें।",
      "Nearby stock, clearly displayed":"नज़दीकी रक्त भंडार की जानकारी","Explore all blood banks":"सभी ब्लड बैंक देखें","Community stories":"समुदाय की कहानियां","Care travels in circles":"मदद सब तक पहुंचती है","Myths vs facts":"मिथक और तथ्य","Clear information saves time":"सही जानकारी समय बचाती है","MYTH":"मिथक","FACT":"तथ्य","Only family members can donate blood.":"केवल परिवार के सदस्य रक्तदान कर सकते हैं।","Eligible voluntary donors from the community may donate if accepted after screening and crossmatch.":"जांच और क्रॉसमैच के बाद योग्य स्वैच्छिक दाता रक्तदान कर सकते हैं।","Donating makes you permanently weak.":"रक्तदान से स्थायी कमजोरी होती है।","For eligible people, normal recovery is supported by rest and fluids; health staff give component-specific guidance.":"योग्य लोगों को आराम और तरल पदार्थ से सामान्य रूप से स्वस्थ होने में मदद मिलती है; स्वास्थ्यकर्मी उचित सलाह देते हैं।",
      "Frequently asked":"अक्सर पूछे जाने वाले प्रश्न","Questions, answered plainly":"आपके सवालों के सरल जवाब","Is NARY LifeLink an emergency medical service?":"क्या NARY LifeLink आपातकालीन चिकित्सा सेवा है?","No. NARY LifeLink is a demo information and coordination portal. For immediate danger call 108 or 112 and follow hospital instructions.":"नहीं। NARY LifeLink केवल जानकारी और समन्वय का डेमो पोर्टल है। तत्काल खतरे में 108 या 112 पर कॉल करें और अस्पताल के निर्देश मानें।","Are the people and phone numbers real?":"क्या यहां के लोग और फोन नंबर असली हैं?","No. This entire website uses obviously fictional demo data. Phone numbers follow a 90000 00000-style pattern and must not be used to contact real people.":"नहीं। इस वेबसाइट पर सभी जानकारी काल्पनिक डेमो डेटा है। फोन नंबर 90000 00000 जैसे प्रारूप में हैं; इनसे असली लोगों से संपर्क न करें।","Can I reserve blood directly from this site?":"क्या मैं इस साइट से सीधे रक्त आरक्षित कर सकता/सकती हूं?","No. This demo cannot reserve or issue blood. Always confirm availability and replacement requirements with the hospital or licensed blood bank.":"नहीं। इस डेमो से रक्त आरक्षित या जारी नहीं किया जा सकता। उपलब्धता और दाता संबंधी आवश्यकताओं की पुष्टि अस्पताल या लाइसेंस प्राप्त ब्लड बैंक से करें।","How is donor eligibility calculated?":"दाता की पात्रता कैसे तय होती है?","The demo considers age, weight, blood group, recent donation date and health checklist responses. Final eligibility is determined by a qualified blood bank.":"डेमो में उम्र, वज़न, रक्त समूह, पिछली बार रक्तदान की तारीख और स्वास्थ्य सूची पर विचार किया जाता है। अंतिम पात्रता योग्य ब्लड बैंक तय करता है।","How often can a person donate whole blood?":"कोई व्यक्ति कितनी बार पूरा रक्तदान कर सकता है?","For healthy adults, a common whole-blood interval is at least 12 weeks (three months) for men and 16 weeks (four months) for women, subject to local policies.":"स्वस्थ वयस्कों में आमतौर पर पुरुषों के लिए कम से कम 12 सप्ताह और महिलाओं के लिए 16 सप्ताह का अंतर रखा जाता है। स्थानीय नियम अलग हो सकते हैं।","What does compatible donor mean?":"उपयुक्त दाता का क्या अर्थ है?","Compatibility depends on blood group and component. The chart on the guide page summarizes common transfusion matches; clinicians make the final call.":"अनुकूलता रक्त समूह और घटक पर निर्भर करती है। मार्गदर्शिका में सामान्य मिलान दिए हैं; अंतिम निर्णय चिकित्सक लेते हैं।",
      "One request can bring the right people together.":"एक अनुरोध सही लोगों को साथ ला सकता है।","Start with the need, then verify every match with the hospital or licensed blood bank.":"ज़रूरत बताएं और हर मेल की पुष्टि अस्पताल या लाइसेंस प्राप्त ब्लड बैंक से करें।","Create emergency request":"आपातकालीन अनुरोध बनाएं","Register as donor":"दाता के रूप में पंजीकरण करें","Not a substitute for medical advice. Verify all blood requirements with a licensed hospital.":"यह चिकित्सकीय सलाह का विकल्प नहीं है। रक्त की सभी आवश्यकताओं की पुष्टि लाइसेंस प्राप्त अस्पताल से करें।","Language changed.":"भाषा बदल दी गई है।",
      "Donor search":"दाता खोज","Find compatible help nearby.":"नज़दीक में उपयुक्त सहायता खोजें।","Search by blood group and location. All profiles are fictional demo records.":"रक्त समूह और स्थान से खोजें। सभी प्रोफाइल काल्पनिक डेमो रिकॉर्ड हैं।","City / area":"शहर / क्षेत्र","Availability":"उपलब्धता","Any":"कोई भी","This week":"इस सप्ताह","Unavailable":"अनुपलब्ध","Gender":"लिंग","Male":"पुरुष","Female":"महिला","Live search name, area or blood group":"नाम, क्षेत्र या रक्त समूह खोजें","Sort":"क्रमबद्ध करें","Nearest":"सबसे नज़दीक","Recently active":"हाल ही में सक्रिय","Most donations":"सबसे अधिक दान","Toggle list view":"सूची दृश्य बदलें","matches":"मेल","Eligibility ≥90 days is shown as an indicator only":"90 दिनों से अधिक की पात्रता केवल संकेतक है","Choose a blood group to see compatible donor groups.":"उपयुक्त दाता समूह देखने के लिए रक्त समूह चुनें।","No donors match these filters":"इन फ़िल्टर से कोई दाता मेल नहीं खाता","Try a wider distance or a nearby city.":"दूरी बढ़ाएं या नज़दीकी शहर चुनें।","Reveal contact":"संपर्क विवरण दिखाएं","Directions":"दिशा-निर्देश",
      "Blood bank network":"ब्लड बैंक नेटवर्क","Know where to ask next.":"जानें कि आगे कहां पूछना है।","Compare demo stock levels and opening status across 25 fictional blood centres.":"25 काल्पनिक रक्त केंद्रों के डेमो स्टॉक और खुलने की स्थिति की तुलना करें।","All cities":"सभी शहर","Component":"घटक","Whole blood":"संपूर्ण रक्त","Platelets":"प्लेटलेट्स","Plasma":"प्लाज़्मा","RBC":"लाल रक्त कोशिकाएं","Status":"स्थिति","Any status":"कोई भी स्थिति","Open now":"अभी खुला है","Map view":"मानचित्र दृश्य","List view":"सूची दृश्य","banks":"ब्लड बैंक","Stock is fictional and not for real use":"स्टॉक काल्पनिक है, वास्तविक उपयोग के लिए नहीं","View details":"विवरण देखें","Blood stock":"रक्त स्टॉक","Closed":"बंद","Scheduled hours":"निर्धारित समय",
      "Emergency request":"आपातकालीन अनुरोध","A clear request can move help faster.":"स्पष्ट अनुरोध से मदद जल्दी मिल सकती है।","Complete the four steps. This demo saves locally and does not contact real people or hospitals.":"चारों चरण पूरे करें। यह डेमो जानकारी स्थानीय रूप से सहेजता है और वास्तविक लोगों या अस्पतालों से संपर्क नहीं करता।","Patient":"मरीज़","Requirement":"आवश्यकता","Hospital":"अस्पताल","Review":"समीक्षा","Patient details":"मरीज़ का विवरण","Patient name":"मरीज़ का नाम","Age":"उम्र","Attendant name":"परिचारक का नाम","Blood requirement":"रक्त की आवश्यकता","Select":"चुनें","Units":"यूनिट","Hospital & location":"अस्पताल और स्थान","Hospital name":"अस्पताल का नाम","Area / address":"क्षेत्र / पता","Contact & review":"संपर्क और समीक्षा","Attendant phone":"परिचारक का फ़ोन","Email (optional)":"ईमेल (वैकल्पिक)","Additional details":"अतिरिक्त विवरण","Back":"वापस","Continue":"जारी रखें","Submit request":"अनुरोध भेजें","Request submitted":"अनुरोध भेज दिया गया","Matched donors":"मेल खाते दाता","Blood banks with stock":"स्टॉक वाले ब्लड बैंक","Share update":"अपडेट साझा करें","Copy message":"संदेश कॉपी करें","Urgent request feed":"तत्काल अनुरोध फ़ीड",
      "Donor registration":"दाता पंजीकरण","Turn readiness into relief.":"तैयारी को राहत में बदलें।","Check basic criteria, register a fictional profile and generate a printable donor card.":"बुनियादी मानदंड जांचें, काल्पनिक प्रोफाइल दर्ज करें और प्रिंट करने योग्य दाता कार्ड बनाएं।","Your details":"आपका विवरण","Full name":"पूरा नाम","Weight (kg)":"वज़न (किग्रा)","Phone":"फ़ोन","Last donation":"पिछला रक्तदान","Quick health check":"त्वरित स्वास्थ्य जांच","Feeling well today":"आज स्वस्थ महसूस कर रहा/रही हूं","No recent infection":"हाल में कोई संक्रमण नहीं","No disqualifying medication":"अयोग्य करने वाली दवा नहीं","Register & create card":"पंजीकरण करें और कार्ड बनाएं","Eligibility preview":"पात्रता पूर्वावलोकन","Complete the form to check common demo criteria.":"सामान्य डेमो मानदंड जांचने के लिए फ़ॉर्म भरें।","Potentially eligible in the demo":"डेमो में संभावित रूप से पात्र","Needs review before donating":"रक्तदान से पहले समीक्षा आवश्यक","Print / save donor card":"दाता कार्ड प्रिंट / सहेजें",
      "Donation readiness, in one place.":"रक्तदान की तैयारी, एक ही जगह।","Your local demo dashboard. Login details are not sent anywhere.":"आपका स्थानीय डेमो डैशबोर्ड। लॉगिन विवरण कहीं नहीं भेजे जाते।","Demo login":"डेमो लॉगिन","Name":"नाम","10-digit phone":"10 अंकों का फ़ोन","Open dashboard":"डैशबोर्ड खोलें","Donor profile":"दाता प्रोफाइल","Donation activity":"रक्तदान गतिविधि","Donation history":"रक्तदान इतिहास","Next eligibility":"अगली पात्रता","Based on a demo 90-day interval":"डेमो के 90-दिन के अंतराल पर आधारित","Achievements":"उपलब्धियां","First Drop":"पहली बूंद","Life Saver":"जीवन रक्षक","Notifications":"सूचनाएं","My blood requests":"मेरे रक्त अनुरोध","No local requests yet.":"अभी तक कोई स्थानीय अनुरोध नहीं।",
      "Safety & education":"सुरक्षा और जानकारी","Prepare clearly. Act calmly.":"स्पष्ट तैयारी करें। शांतिपूर्वक कार्रवाई करें।","Practical guidance for emergencies, donation and blood components. This is not medical advice.":"आपातकाल, रक्तदान और रक्त घटकों के लिए व्यावहारिक मार्गदर्शन। यह चिकित्सकीय सलाह नहीं है।","Compatibility":"अनुकूलता","Who can donate":"कौन रक्तदान कर सकता है","Before & after":"पहले और बाद में","Scenarios":"स्थितियां","Components":"रक्त घटक","FAQ":"अक्सर पूछे जाने वाले प्रश्न","Emergency steps: first minutes matter":"आपातकालीन कदम: शुरुआती मिनट महत्वपूर्ण हैं","Call for help":"मदद के लिए कॉल करें","Prepare information":"जानकारी तैयार रखें","Contact the hospital":"अस्पताल से संपर्क करें","Blood group compatibility":"रक्त समूह अनुकूलता","Who can and cannot donate":"कौन रक्तदान कर सकता है और कौन नहीं","Before, during and after donation":"रक्तदान से पहले, दौरान और बाद में","Emergency scenarios":"आपातकालीन स्थितियां","Blood components and shelf life":"रक्त घटक और भंडारण अवधि","Universal red-cell donor":"सार्वभौमिक लाल रक्त कोशिका दाता","Universal red-cell recipient":"सार्वभौमिक लाल रक्त कोशिका प्राप्तकर्ता",      "A calm, connected emergency blood portal for finding help, coordinating donors and learning safely.":"मदद पाने, दाताओं का समन्वय करने और सुरक्षित जानकारी के लिए एक सरल आपातकालीन रक्त पोर्टल।","Blood recipient":"रक्त प्राप्तकर्ता","Hospital physician":"अस्पताल के चिकित्सक","Regular donor":"नियमित दाता","A volunteer reached our family within twenty minutes. The clear status updates helped us stay calm during a terrifying night.":"बीस मिनट में एक स्वयंसेवक हमारे परिवार तक पहुंचा। स्थिति की स्पष्ट जानकारी से कठिन रात में हमें शांत रहने में मदद मिली।","NARY LifeLink makes emergency coordination easier by bringing available donors, stock levels and hospital details into one place.":"उपलब्ध दाताओं, स्टॉक और अस्पताल की जानकारी को एक जगह लाकर NARY LifeLink आपातकालीन समन्वय आसान बनाता है।","The eligibility reminder and simple request process gave me the confidence to donate regularly.":"पात्रता की याद और आसान अनुरोध प्रक्रिया ने मुझे नियमित रक्तदान का भरोसा दिया।","e.g. Hyderabad":"जैसे: हैदराबाद","Safety disclaimer:":"सुरक्षा अस्वीकरण:"
    }
  };
  const originalText=new WeakMap(),originalAttributes=new WeakMap();
  let activeLanguage="en";

  function applyLanguage(language=activeLanguage){
    activeLanguage=translations[language]?language:"en";
    document.documentElement.lang=activeLanguage;
    const dictionary=translations[activeLanguage]||{};
    document.querySelectorAll("[data-reveal-headline]").forEach(element=>{
      if(!element.dataset.i18nOriginal)element.dataset.i18nOriginal=element.textContent.trim();
      const original=element.dataset.i18nOriginal;
      const translated=dictionary[original]||original;
      if(element.textContent.trim()!==translated)element.textContent=translated;
    });
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    let node;
    while((node=walker.nextNode())){
      if(!originalText.has(node))originalText.set(node,node.data);
      const original=originalText.get(node),trimmed=original.trim();
      if(!trimmed)continue;
      node.data=original.replace(trimmed,dictionary[trimmed]||trimmed);
    }
    document.body.querySelectorAll("*").forEach(element=>{
      ["placeholder","aria-label","title"].forEach(attribute=>{
        if(!element.hasAttribute(attribute))return;
        let originals=originalAttributes.get(element);
        if(!originals){originals={};originalAttributes.set(element,originals);}
        if(!(attribute in originals))originals[attribute]=element.getAttribute(attribute);
        const original=originals[attribute];
        element.setAttribute(attribute,dictionary[original]||original);
      });
    });
  }

  function injectSharedUI() {
    const savedTheme=localStorage.getItem("lifelink_theme")||"light";
    document.documentElement.dataset.theme=savedTheme;
    document.head.insertAdjacentHTML("beforeend",'<meta name="theme-color" content="#D90429">');
    const favicon=document.querySelector('link[rel="icon"]')||document.head.appendChild(document.createElement("link"));
    favicon.setAttribute("rel","icon");
    favicon.setAttribute("href","assets/nary-lifelink-logo.png");

    const pre=document.createElement("div");
    pre.className="preloader"; pre.innerHTML='<div class="preloader-drop" aria-label="Loading"></div>';
    document.body.prepend(pre);

    const progress=document.createElement("div");progress.className="scroll-progress";
    document.body.prepend(progress);

    const nav=document.createElement("header");
    nav.className="navbar";
    nav.innerHTML=`
      <a class="nav-logo" href="index.html" aria-label="NARY LifeLink home"><span class="nav-logo-mark"><img src="assets/nary-lifelink-logo.png" alt="NARY LifeLink"></span></a>
      <nav class="nav-links" aria-label="Primary navigation">
        ${Object.entries(pages).map(([p,label])=>`<a href="${p}" class="${p===fileName?"active":""}">${label}</a>`).join("")}
      </nav>
      <div class="nav-actions">
        <select class="language-select" aria-label="Language">
          <option value="en">EN</option><option value="te">తెలు</option><option value="hi">हि</option>
        </select>
        <button class="icon-btn theme-toggle" aria-label="Toggle dark mode">${savedTheme==="dark"?icon("sun"):icon("moon")}</button>
        <a class="btn btn-small" href="request-blood.html">Request Blood</a>
        <button class="icon-btn menu-btn" aria-label="Open menu" aria-expanded="false">${icon("menu")}</button>
      </div>`;
    document.body.prepend(nav);

    const drawer=document.createElement("nav");
    drawer.className="nav-drawer glass";
    drawer.setAttribute("aria-label","Mobile navigation");
    drawer.innerHTML=Object.entries(pages).map(([p,label])=>`<a href="${p}">${label}</a>`).join("");
    document.body.append(drawer);

    const footer=document.createElement("footer");
    footer.className="footer";
    footer.innerHTML=`
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand"><a class="nav-logo" href="index.html"><span class="nav-logo-mark"><img src="assets/nary-lifelink-logo.png" alt="NARY LifeLink"></span></a><p class="muted">A calm, connected emergency blood portal for finding help, coordinating donors and learning safely.</p></div>
          <div><h3>Explore</h3><a href="find-donor.html">Find a donor</a><a href="blood-banks.html">Blood banks</a><a href="request-blood.html">Request blood</a></div>
          <div><h3>Community</h3><a href="become-donor.html">Become a donor</a><a href="dashboard.html">Dashboard</a><a href="guide.html">Safety guide</a><a href="login.html">Login</a></div>
          <div><h3>Emergency</h3><a href="tel:108">Call 108</a><a href="tel:112">Call 112</a><a href="guide.html#emergency">Emergency steps</a></div>
        </div>
        <div class="footer-bottom"><span>© 2026 NARY LifeLink. Demo data — not real people or real availability.</span><span>Not a substitute for medical advice. Verify all blood requirements with a licensed hospital.</span></div>
      </div>`;
    document.body.append(footer);

    const sos=document.createElement("button");
    sos.className="sos-fab";sos.setAttribute("aria-label","Open emergency SOS");sos.textContent="SOS";
    document.body.append(sos);

    const modal=document.createElement("div");
    modal.className="modal";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label","Emergency assistance");
    modal.innerHTML=`
      <div class="modal-dialog"><div class="modal-header"><h3>Emergency Assistance</h3><button class="icon-btn modal-close" aria-label="Close">×</button></div>
      <p class="muted">If someone is in immediate danger, call now and follow the responder's instructions.</p>
      <div class="emergency-number"><span><strong>108</strong><br><small>Ambulance</small></span><a class="btn btn-small" href="tel:108">${icon("phone")} Call</a></div>
      <div class="emergency-number"><span><strong>112</strong><br><small>National emergency</small></span><a class="btn btn-small" href="tel:112">${icon("phone")} Call</a></div>
      <a class="btn btn-block btn-secondary" style="margin-top:12px" href="guide.html#emergency">Open emergency guide</a></div>`;
    document.body.append(modal);

    const toastRegion=document.createElement("div");toastRegion.className="toast-region";toastRegion.setAttribute("aria-live","polite");
    document.body.append(toastRegion);
  }

  function bindSharedEvents() {
    const theme=document.querySelector(".theme-toggle");
    theme?.addEventListener("click",()=>{
      const next=document.documentElement.dataset.theme==="dark"?"light":"dark";
      document.documentElement.dataset.theme=next;
      localStorage.setItem("lifelink_theme",next);
      theme.innerHTML=next==="dark"?icon("sun"):icon("moon");
    });

    const lang=document.querySelector(".language-select");
    const savedLang=localStorage.getItem("lifelink_lang")||"en";
    if(lang){
      lang.value=translations[savedLang]?savedLang:"en";
      applyLanguage(lang.value);
      lang.addEventListener("change",()=>{
        localStorage.setItem("lifelink_lang",lang.value);
        applyLanguage(lang.value);
        window.LifeLinkAnimations?.initHeadline();
        toast(translations[lang.value]?.["Language changed."]||"Language changed.","success");
      });
      new MutationObserver(()=>applyLanguage()).observe(document.body,{childList:true,subtree:true});
    }

    const menu=document.querySelector(".menu-btn"),drawer=document.querySelector(".nav-drawer");
    menu?.addEventListener("click",()=>{
      const open=drawer.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));
    });

    const modal=document.querySelector(".modal");
    document.querySelector(".sos-fab")?.addEventListener("click",()=>{
      modal.classList.add("open");document.body.classList.add("modal-open");
      modal.querySelector(".modal-close")?.focus();
    });
    modal?.addEventListener("click",(e)=>{
      if(e.target===modal||e.target.closest(".modal-close")){
        modal.classList.remove("open");document.body.classList.remove("modal-open");
      }
    });
    document.addEventListener("keydown",(e)=>{if(e.key==="Escape"){modal?.classList.remove("open");document.body.classList.remove("modal-open");}});

    window.addEventListener("scroll",()=>{
      const nav=document.querySelector(".navbar");
      nav?.classList.toggle("shrunk",window.scrollY>30);
      const max=document.documentElement.scrollHeight-window.innerHeight;
      document.querySelector(".scroll-progress").style.width=(max>0?(window.scrollY/max)*100:0)+"%";
    },{passive:true});
  }

  function toast(message,type="success") {
    const region=document.querySelector(".toast-region");
    if(!region)return;
    const el=document.createElement("div");el.className="toast "+type;el.textContent=message;
    region.append(el);window.setTimeout(()=>el.remove(),3200);
  }

  function initAccordions(){
    if(document.documentElement.dataset.accordionsReady==="true")return;
    document.documentElement.dataset.accordionsReady="true";
    document.addEventListener("click",event=>{
      const btn=event.target.closest(".accordion-button");
      if(!btn)return;
      const item=btn.closest(".accordion-item"),content=item?.querySelector(".accordion-content");
      if(!item||!content)return;
      const open=item.classList.toggle("open");
      btn.setAttribute("aria-expanded",String(open));
      content.style.maxHeight=open?content.scrollHeight+"px":"0";
    });
  }

  function initRippleAndMagnetic(){
    document.querySelectorAll(".btn").forEach(btn=>{
      btn.addEventListener("click",e=>{
        const rect=btn.getBoundingClientRect?.();
        const r=document.createElement("span");r.className="ripple";
        r.style.left=(e.clientX-(rect?.left||0)-40)+"px";r.style.top=(e.clientY-(rect?.top||0)-40)+"px";
        r.style.width=r.style.height="80px";btn.append(r);setTimeout(()=>r.remove(),650);
      });
      if(matchMedia("(pointer:fine)").matches){
        btn.addEventListener("mousemove",e=>{
          const r=btn.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
          if(btn.classList.contains("btn-small"))return;
          btn.style.transform=`translate(${x*.06}px,${y*.08}px)`;
        });
        btn.addEventListener("mouseleave",()=>btn.style.transform="");
      }
    });
  }

  window.LifeLink={
    icon,toast,translations,
    initAccordions,initRippleAndMagnetic,
    escapeHTML(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"})[c]);}
  };

  injectSharedUI();
  bindSharedEvents();
  window.addEventListener("load",()=>window.setTimeout(()=>document.querySelector(".preloader")?.classList.add("done"),280));
})();
