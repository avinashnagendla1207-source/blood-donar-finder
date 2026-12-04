(function () {
  "use strict";

  const groups = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];
  const cities = ["Rajahmundry","Visakhapatnam","Vijayawada","Hyderabad","Chennai","Bengaluru","Kurnool","Guntur","Nellore","Tirupati","Warangal","Mumbai","Kadapa"];
  const areas = ["Gandhi Nagar","Downtown","Madhapur","Kukatpally","Banjara Hills","T Nagar","Indiranagar","MG Road","Labbipet","Bhimavaram","Fort Road","Lake View"];
  const firstNames = ["Avina","Ramesh","M. Siddhar","Vishnu","Jshwant","Aravindh","Akram","Hashwanth","Kumar","Sharath","Ram","Charn","Teja","Chaitanya","Venkata","Rahul","Shanmukh","Prudhvi","Narasimha","Siddartha","Guru","Sharan","Gouse","Anirudh","Sasi","Kiran","Naga","Prasad","Dinesh","Navadeep","Charak","Karthik","Lucky","Lakshmi","Patji"];
  const lastNames = ["Sreddy","Satyam","Reddy"];

  const compatibility = {
    "A+": { donate:["A+","AB+"], receive:["A+","A-","O+","O-"] },
    "A-": { donate:["A+","A-","AB+","AB-"], receive:["A-","O-"] },
    "B+": { donate:["B+","AB+"], receive:["B+","B-","O+","O-"] },
    "B-": { donate:["B+","B-","AB+","AB-"], receive:["B-","O-"] },
    "AB+": { donate:["AB+"], receive:["A+","A-","B+","B-","AB+","AB-","O+","O-"] },
    "AB-": { donate:["AB+","AB-"], receive:["A-","B-","AB-","O-"] },
    "O+": { donate:["O+","A+","B+","AB+"], receive:["O+","O-"] },
    "O-": { donate:["A+","A-","B+","B-","AB+","AB-","O+","O-"], receive:["O-"] }
  };

  const donors = [];
  for (let i = 1; i <= 72; i++) {
    const nameIndex = i - 1;
    const group = groups[(i * 3) % groups.length];
    const cityIndex = i % cities.length;
    const city = cities[cityIndex];
    const statusCycle = i % 9;
    const status = statusCycle < 5 ? "Available now" : statusCycle < 7 ? "This week" : "Unavailable";
    const daysAgo = 95 + ((i * 37) % 520);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    donors.push({
      id:"DL-"+String(i).padStart(4,"0"),
      name:firstNames[nameIndex % firstNames.length]+" "+lastNames[Math.floor(nameIndex / firstNames.length)],
      bloodGroup:group,
      city,
      area:areas[(i*7)%areas.length],
      distance:(.8 + ((i*1.73)%38)).toFixed(1),
      lastDonated:date.toISOString().slice(0,10),
      status,
      verified:i % 6 !== 0,
      donations:1 + (i*7)%18,
      gender:i % 2 ? "Female":"Male",
      phone:"90000 "+String(10000+(i*137)%89999),
      active:i % 4,
      age:18+(i*11)%48,
      weight:50+(i*9)%45
    });
  }

  const bankNames = [
    "Rajahmundry Central Blood Bank","Apollo Blood Centre","KIMS Blood Bank","Andhra Medical College Blood Bank",
    "Red Cross Regional Blood Bank","Vijaya Blood Centre","Osmania General Blood Bank","Hyderabad Medical Blood Services",
    "SIMS Blood Bank","Chennai General Blood Centre","Fortis Blood Bank","Manipal Blood Centre",
    "Victoria Blood Bank","Sri Rama Hospital Blood Bank","MGM Blood Services","NRI Medical Blood Centre",
    "Guntur Life Blood Bank","Warangal Red Cross Centre","Tirupati Blood Collection Centre","Kurnool District Blood Bank",
    "Bengaluru Care Blood Bank","Mumbai Central Blood Resources","Lake View Blood Bank","Community Blood Aid",
    "National Life Blood Centre"
  ];

  const banks = bankNames.map((name,i) => {
    const city = cities[i % cities.length];
    const stock = {};
    groups.forEach((g,j) => {
      const n=(i*5+j*3)%4;
      stock[g]=["Available","Low","Critical","Out of stock"][n];
    });
    return {
      id:"BB-"+String(i+1).padStart(3,"0"),
      name,
      city,
      address:(10+i)+" "+areas[i%areas.length]+", "+city+", India",
      phone:"90000 "+String(20000+((i*173)%79999)),
      hours24:i % 3 !== 1,
      open:i % 5 !== 2,
      lastUpdated:(i%55)+" min ago",
      stock,
      x:8+(i*11)%84,
      y:8+(i*17)%76,
      components:["Whole blood","Platelets","Plasma","RBC"]
    };
  });

  const requests = [
    ["A+","Rajahmundry","Critical","RBC"],["O-","Hyderabad","Critical","Whole blood"],["B+","Vijayawada","Urgent","Platelets"],
    ["AB+","Chennai","Planned","Whole blood"],["A-","Bengaluru","Urgent","RBC"],["O+","Visakhapatnam","Critical","Whole blood"],
    ["B-","Guntur","Urgent","Platelets"],["A+","Warangal","Planned","Plasma"],["O+","Tirupati","Urgent","RBC"],
    ["AB-","Mumbai","Critical","Whole blood"],["B+","Hyderabad","Urgent","Platelets"],["A-","Nellore","Planned","RBC"],
    ["O-","Kurnool","Critical","Whole blood"],["AB+","Bengaluru","Urgent","Plasma"],["A+","Chennai","Urgent","RBC"]
  ].map((r,i) => ({
    id:"REQ-"+String(5001+i),
    bloodGroup:r[0], city:r[1], urgency:r[2], component:r[3], units:1+(i%4),
    status:["Finding donors","Donors alerted","Matched","Hospital confirmed"][i%4],
    patient:"Demo Patient "+(i+1),
    created:i===0?"Just now":(i+2)+" min ago"
  }));

  const testimonials = [
    {name:"Kavya R.",role:"Blood recipient",text:"A volunteer reached our family within twenty minutes. The clear status updates helped us stay calm during a terrifying night."},
    {name:"Dr. Arvind P.",role:"Hospital physician",text:"NARY LifeLink makes emergency coordination easier by bringing available donors, stock levels and hospital details into one place."},
    {name:"Mohammed Z.",role:"Regular donor",text:"The eligibility reminder and simple request process gave me the confidence to donate regularly."},
    {name:"Sneha M.",role:"Thalassemia caregiver",text:"The education guide helped our family understand components and prepare the right documents before every transfusion."},
    {name:"Ravi Teja",role:"Community volunteer",text:"During an accident, we found compatible responders quickly and kept everyone informed."},
    {name:"Anusha G.",role:"First-time donor",text:"The donor card and health checklist made my first donation feel organized and reassuring."}
  ];

  const faqs = [
    ["Is NARY LifeLink an emergency medical service?","No. NARY LifeLink is a demo information and coordination portal. For immediate danger call 108 or 112 and follow hospital instructions."],
    ["Are the people and phone numbers real?","No. This entire website uses obviously fictional demo data. Phone numbers follow a 90000 00000-style pattern and must not be used to contact real people."],
    ["Can I reserve blood directly from this site?","No. This demo cannot reserve or issue blood. Always confirm availability and replacement requirements with the hospital or licensed blood bank."],
    ["How is donor eligibility calculated?","The demo considers age, weight, blood group, recent donation date and health checklist responses. Final eligibility is determined by a qualified blood bank."],
    ["How often can a person donate whole blood?","For healthy adults, a common whole-blood interval is at least 12 weeks (three months) for men and 16 weeks (four months) for women, subject to local policies."],
    ["What does compatible donor mean?","Compatibility depends on blood group and component. The chart on the guide page summarizes common transfusion matches; clinicians make the final call."],
    ["What documents might a hospital ask for?","Common items include the patient's ID, a signed blood requirement/requisition note, referral or admission details, and an attendant ID. Requirements vary."],
    ["Can I find platelets and plasma?","Yes. Blood banks list component availability in the demo stock table, and urgent requests can specify whole blood, RBC, plasma or platelets."],
    ["What is a replacement donor?","A replacement donor is an eligible person arranged to replace units issued by the hospital or blood bank. Policies differ by institution and region."],
    ["Is O negative a universal donor?","O negative red cells can be used for patients of all ABO and Rh types in emergencies, while a compatible crossmatch remains important whenever time allows."]
  ];

  function getCompatibleGroups(group, direction) {
    const rule=compatibility[group];
    if (!rule) return [];
    return direction==="receive" ? rule.receive : rule.donate;
  }

  function filterDonors(filters={}) {
    const savedProfiles=JSON.parse(localStorage.getItem("lifelink_registered_donors")||"null");
    const legacyProfile=JSON.parse(localStorage.getItem("lifelink_new_donor")||"null");
    const saved=Array.isArray(savedProfiles)?savedProfiles:(legacyProfile?[legacyProfile]:[]);
    let result=donors.concat(saved);
    if (filters.bloodGroup) {
      if (filters.exactBloodGroup) {
        result=result.filter(d => d.bloodGroup===filters.bloodGroup);
      } else {
        const compatible=getCompatibleGroups(filters.bloodGroup,"receive");
        result=result.filter(d => compatible.includes(d.bloodGroup));
      }
    }
    if (filters.city) result=result.filter(d=>d.city.toLowerCase().includes(filters.city.toLowerCase()));
    if (filters.area) result=result.filter(d=>d.area.toLowerCase().includes(filters.area.toLowerCase()));
    if (filters.availability && filters.availability!=="Any") result=result.filter(d=>d.status===filters.availability);
    if (filters.gender && filters.gender!=="Any") result=result.filter(d=>d.gender===filters.gender);
    if (filters.eligibleOnly) result=result.filter(d=>calculateEligibility(d).eligible);
    if (filters.maxDistance) result=result.filter(d=>Number(d.distance)<=Number(filters.maxDistance));
    if (filters.query) {
      const q=filters.query.toLowerCase();
      result=result.filter(d=>(d.name+" "+d.city+" "+d.area+" "+d.bloodGroup).toLowerCase().includes(q));
    }
    if (filters.sort==="nearest") result.sort((a,b)=>Number(a.distance)-Number(b.distance));
    if (filters.sort==="recent") result.sort((a,b)=>new Date(b.lastDonated)-new Date(a.lastDonated));
    if (filters.sort==="donations") result.sort((a,b)=>b.donations-a.donations);
    return result;
  }

  function matchDonorsForRequest(req) {
    return filterDonors({bloodGroup:req.bloodGroup,city:req.city,maxDistance:999,sort:"nearest"}).slice(0,12);
  }

  function calculateEligibility(d) {
    const age=Number(d.age)||0, weight=Number(d.weight)||0, reasons=[];
    let health=true;
    if (d.healthChecklist) {
      health=Object.values(d.healthChecklist).every(v=>v===true);
      if (!health) reasons.push("One or more health-screening answers need medical review.");
    }
    if (age<18) reasons.push("Minimum age is 18 years.");
    if (age>65) reasons.push("Age is above the common 65-year upper limit.");
    if (weight<50) reasons.push("Minimum weight is 50 kg.");
    if (d.lastDonationDate) {
      const last=new Date(d.lastDonationDate), now=new Date();
      const days=Math.floor((now-last)/(1000*60*60*24));
      if (days<90) reasons.push(`Wait ${90-days} more day(s) from the last donation.`);
    }
    if (!reasons.length) reasons.push("Basic demo criteria are met.");
    return {eligible:reasons.length===1&&reasons[0].includes("Basic demo"),reasons};
  }

  window.LifeLinkData={
    groups,cities,areas,compatibility,donors,banks,requests,testimonials,faqs,
    getCompatibleGroups,filterDonors,matchDonorsForRequest,calculateEligibility
  };
})();
