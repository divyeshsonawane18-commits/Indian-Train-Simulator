/* Western suburban station identity profiles. Footbridge offsets and roof geometry
   are game approximations. documented counts from MRVC/RITES Final ESIA 2023,
   sections 3.3 (Mumbai Central, Kandivali, Mira Road, Bhayandar, Vasai, Nalasopara);
   Dadar WR/Andheri public platform summaries. Other entries intentionally omit counts. */
'use strict';
window.StationLayouts=(()=>{
 const raw={
 CCG:[[],0x425c78,'terminal',4,'Four terminal faces; roofed concourse and platform extensions'],
 MEL:[[-245,25],0x6d8793,'urban',4,'South Mumbai coastal approach'],
 CYR:[[-230,24],0x617f8b,'urban',4,'Girgaon suburban station'],
 GTR:[[-244,28],0x7b858d,'urban',4,'South Mumbai suburban station'],
 MMCT:[[-285,-105,34],0x8c4338,'terminal',4,'Four suburban platform faces; linked to long-distance concourse'],
 MX:[[-285,-75],0x78959d,'yard',null,'Racecourse district and suburban railway facilities'],
 PL:[[-315,-98,31],0x87503b,'mill',null,'Mill district; dense redevelopment'],
 PBHD:[[-265,-80],0x536c82,'urban',null,'Closely spaced urban platforms'],
 DDR:[[-352,-238,-105,34],0x34677f,'interchange',7,'Western-side interchange; seven platform faces'],
 MRU:[[-264,-66],0x597b76,'urban',null,'Compact residential station'],
 MM:[[-290,-75,35],0x597d73,'junction',null,'Harbour connection and estuary approach'],
 BA:[[-316,-150,22],0x984b36,'heritage',7,'Heritage tiled roof; Harbour interchange'],
 KHAR:[[-300,-72],0x5a768b,'urban',null,'Suburban station'],
 STC:[[-320,-160,35],0x566e9a,'urban',null,'Western and Harbour line area'],
 VLP:[[-292,-110,30],0x5d8494,'urban',null,'Airport district'],
 ADH:[[-350,-220,-100,32],0x367482,'interchange',8,'Harbour, slow, fast and terminating services'],
 JOS:[[-300,-76],0x7b929c,'urban',null,'Suburban station'],
 RMAR:[[-310,-87],0x478795,'modern',null,'Modern station'],
 GMN:[[-330,-160,28],0x336f8f,'interchange',null,'Harbour line terminal connection'],
 MDD:[[-315,-90,25],0x586f91,'urban',null,'Dense towers'],
 KILE:[[-356,-255,-123,32],0x587594,'depot',4,'West home platform, island pair, fourth single-face platform; four footbridges'],
 BVI:[[-398,-243,-120,18],0x245b87,'interchange',null,'Major suburban and long-distance interchange'],
 DIC:[[-300,-80],0x648478,'lowland',null,'Creek-side suburb'],
 MIRA:[[-315,-140,30],0x77929d,'saltpan',4,'West home platform, other island platforms; salt land to west'],
 BYR:[[-356,-232,-90,32],0x5b899a,'wide',8,'East home platform, other island faces; four footbridges including municipal bridge'],
 NIG:[[-284,-96,28],0x809b92,'wetland',null,'Wetlands and newer development'],
 BSR:[[-170,32],0x507c81,'junction',7,'Island platform pairs 2/3, 4/5, 6/7; two bridges at middle and north'],
 NSP:[[-340,-150,32],0x7c879d,'suburban',4,'Home platforms 1 and 4, island 2/3; three bridges'],
 VR:[[-350,-230,-95,30],0x395b83,'terminal',null,'Suburban turnback hub']
 };
 const profiles=Object.fromEntries(Object.entries(raw).map(([code,[bridges,color,kind,platforms,detail]])=>[code,{code,bridges,color,kind,platforms,detail}]));
 return {profiles,get:code=>profiles[code]||null};
})();
