// Car brands and their current / recent models, with a body type for each.
// h hatchback · s sedan · c coupe · v convertible · w wagon/estate · u SUV/crossover · m MPV/van · p pickup
// Names are used only to identify the customer's car; no logos or brand artwork are shown.

const RAW = {
  // ---- India ----
  'Maruti Suzuki': 'Alto K10:h,S-Presso:h,Celerio:h,Wagon R:h,Ignis:h,Swift:h,Baleno:h,Dzire:s,Ciaz:s,Fronx:u,Brezza:u,Grand Vitara:u,Victoris:u,Jimny:u,e Vitara:u,Ertiga:m,XL6:m,Invicto:m,Eeco:m',
  Tata: 'Tiago:h,Tiago EV:h,Tigor:s,Altroz:h,Punch:u,Punch EV:u,Nexon:u,Nexon EV:u,Curvv:u,Curvv EV:u,Harrier:u,Harrier EV:u,Safari:u,Sierra:u',
  Mahindra: 'XUV 3XO:u,XUV400:u,Thar:u,Thar Roxx:u,Bolero:u,Bolero Neo:u,Scorpio Classic:u,Scorpio N:u,XUV700:u,XUV 7XO:u,BE 6:u,XEV 9e:u,XEV 9S:u,Marazzo:m,Bolero Maxx Pik-Up:p',
  'Force Motors': 'Gurkha:u,Trax Cruiser:m',
  Datsun: 'redi-GO:h,GO:h,GO+:m',
  // ---- Korea ----
  Hyundai: 'Grand i10 Nios:h,i20:h,i20 N Line:h,Aura:s,Verna:s,Exter:u,Venue:u,Creta:u,Creta Electric:u,Alcazar:u,Tucson:u,Kona:u,Santa Fe:u,Palisade:u,Ioniq 5:u,Ioniq 6:s,Ioniq 9:u,Elantra:s,Sonata:s,Santa Cruz:p,Staria:m',
  Kia: 'Picanto:h,Rio:h,Sonet:u,Syros:u,Seltos:u,Carens:m,Carens Clavis:m,Carnival:m,K5:s,EV3:u,EV4:s,EV6:u,EV9:u,Niro:u,Sportage:u,Sorento:u,Telluride:u,Tasman:p',
  Genesis: 'G70:s,G80:s,G90:s,GV60:u,GV70:u,GV80:u',
  // ---- Japan ----
  Toyota: 'Glanza:h,Yaris:h,GR Yaris:h,GR Corolla:h,Prius:h,Corolla:s,Camry:s,Crown:s,Urban Cruiser Hyryder:u,Urban Cruiser Taisor:u,C-HR:u,Corolla Cross:u,RAV4:u,bZ4X:u,Highlander:u,Grand Highlander:u,4Runner:u,Fortuner:u,Legender:u,Land Cruiser 300:u,Land Cruiser Prado:u,Sequoia:u,Rumion:m,Innova Crysta:m,Innova Hycross:m,Vellfire:m,Sienna:m,Hilux:p,Tacoma:p,Tundra:p,GR86:c,GR Supra:c',
  Honda: 'Jazz:h,Fit:h,Amaze:s,City:s,City e:HEV:s,Civic:s,Accord:s,Elevate:u,WR-V:u,HR-V:u,ZR-V:u,CR-V:u,Passport:u,Pilot:u,Prologue:u,e:Ny1:u,Odyssey:m,Ridgeline:p',
  Nissan: 'Micra:h,Leaf:h,Sunny:s,Versa:s,Sentra:s,Altima:s,Magnite:u,Kicks:u,Juke:u,Qashqai:u,X-Trail:u,Rogue:u,Murano:u,Ariya:u,Pathfinder:u,Armada:u,Patrol:u,Navara:p,Frontier:p,Z:c,GT-R:c',
  Mazda: 'Mazda2:h,Mazda3:h,Mazda6:s,CX-3:u,CX-30:u,CX-5:u,CX-50:u,CX-60:u,CX-70:u,CX-90:u,MX-30:u,MX-5 Miata:v',
  Subaru: 'Impreza:h,Legacy:s,WRX:s,Outback:w,Crosstrek:u,Forester:u,Ascent:u,Solterra:u,BRZ:c',
  Mitsubishi: 'Mirage:h,ASX:u,Eclipse Cross:u,Outlander:u,Pajero Sport:u,Xpander:m,Triton:p',
  Suzuki: 'Swift:h,Ignis:h,Vitara:u,S-Cross:u,Across:u,Jimny:u,Swace:w',
  Lexus: 'IS:s,ES:s,LS:s,UX:u,NX:u,RZ:u,RX:u,TX:u,GX:u,LX:u,LM:m,LC:c',
  Infiniti: 'Q50:s,QX50:u,QX60:u,QX80:u',
  Acura: 'Integra:h,TLX:s,RDX:u,MDX:u,ZDX:u',
  Isuzu: 'MU-X:u,D-Max:p,D-Max V-Cross:p',
  // ---- Germany ----
  BMW: '1 Series:h,2 Series Gran Coupe:s,3 Series:s,3 Series Gran Limousine:s,5 Series:s,7 Series:s,i4:s,i5:s,i7:s,M3:s,M5:s,2 Series Coupe:c,4 Series:c,8 Series:c,M2:c,M4:c,Z4:v,X1:u,iX1:u,X2:u,X3:u,iX3:u,X4:u,X5:u,X6:u,X7:u,iX:u,XM:u',
  'Mercedes-Benz': 'A-Class:h,A-Class Limousine:s,C-Class:s,CLA:s,E-Class:s,S-Class:s,Maybach S-Class:s,EQE:s,EQS:s,CLE:c,AMG GT:c,SL:v,GLA:u,GLB:u,GLC:u,GLC Coupe:u,GLE:u,GLE Coupe:u,GLS:u,Maybach GLS:u,G-Class:u,EQA:u,EQB:u,EQE SUV:u,EQS SUV:u,V-Class:m,Sprinter:m',
  Audi: 'A3:s,A4:s,A5 Sportback:s,A6:s,A8:s,RS3:s,e-tron GT:s,RS6 Avant:w,TT:c,RS5:c,R8:c,Q2:u,Q3:u,Q3 Sportback:u,Q4 e-tron:u,Q5:u,Q6 e-tron:u,Q7:u,Q8:u,Q8 e-tron:u,RS Q8:u',
  Volkswagen: 'Polo:h,Golf:h,Golf GTI:h,ID.3:h,Virtus:s,Jetta:s,Arteon:s,ID.7:s,Passat:w,T-Cross:u,T-Roc:u,Taigun:u,Taos:u,Tiguan:u,Atlas:u,Touareg:u,ID.4:u,ID. Buzz:m,Amarok:p',
  Porsche: 'Taycan:s,Panamera:s,911:c,718 Cayman:c,718 Boxster:v,Macan:u,Macan Electric:u,Cayenne:u,Cayenne Coupe:u',
  Opel: 'Corsa:h,Astra:h,Mokka:u,Frontera:u,Grandland:u',
  Smart: 'ForTwo:h,#1:u,#3:u',
  // ---- Czech, Spain, Romania ----
  Skoda: 'Fabia:h,Scala:h,Slavia:s,Octavia:s,Superb:s,Kylaq:u,Kamiq:u,Kushaq:u,Karoq:u,Kodiaq:u,Enyaq:u,Elroq:u',
  Seat: 'Ibiza:h,Leon:h,Arona:u,Ateca:u,Tarraco:u',
  Cupra: 'Born:h,Leon:h,Formentor:u,Terramar:u,Tavascan:u',
  Dacia: 'Sandero:h,Spring:h,Logan:s,Duster:u,Bigster:u,Jogger:m',
  // ---- France, Italy ----
  Renault: 'Kwid:h,Clio:h,Renault 5 E-Tech:h,Kiger:u,Duster:u,Captur:u,Arkana:u,Austral:u,Renault 4 E-Tech:u,Scenic E-Tech:u,Megane E-Tech:u,Rafale:u,Espace:u,Triber:m',
  Peugeot: '208:h,308:h,408:s,508:s,2008:u,3008:u,5008:u,Rifter:m',
  'Citroën': 'Ami:h,C3:h,eC3:h,C4:h,C5 X:s,C3 Aircross:u,Basalt:u,C5 Aircross:u',
  Fiat: '500:h,500e:h,Panda:h,Grande Panda:h,Tipo:h,600:u,Doblo:m',
  'Alfa Romeo': 'Giulia:s,Junior:u,Tonale:u,Stelvio:u',
  Maserati: 'Ghibli:s,Quattroporte:s,MC20:c,GranTurismo:c,Grecale:u,Levante:u',
  Ferrari: '458 Spider:v,296 GTB:c,SF90 Stradale:c,Roma:c,Amalfi:c,12Cilindri:c,849 Testarossa:c,F80:c,Purosangue:u',
  Lamborghini: 'Huracán:c,Temerario:c,Revuelto:c,Urus:u',
  // ---- UK, Sweden ----
  'Land Rover': 'Defender:u,Discovery:u,Discovery Sport:u,Range Rover:u,Range Rover Sport:u,Range Rover Velar:u,Range Rover Evoque:u',
  Jaguar: 'XE:s,XF:s,F-Type:c,E-Pace:u,F-Pace:u,I-Pace:u',
  Mini: 'Cooper 3-door:h,Cooper 5-door:h,John Cooper Works:h,Cooper Convertible:v,Aceman:u,Countryman:u',
  'Aston Martin': 'Vantage:c,DB12:c,Vanquish:c,DBX:u',
  Bentley: 'Flying Spur:s,Continental GT:c,Bentayga:u',
  'Rolls-Royce': 'Ghost:s,Phantom:s,Spectre:c,Cullinan:u',
  McLaren: 'Artura:c,750S:c,GTS:c,W1:c',
  Lotus: 'Emeya:s,Emira:c,Eletre:u',
  MG: 'Comet EV:h,MG4 EV:h,MG5:w,Astor:u,ZS EV:u,HS:u,Hector:u,Hector Plus:u,Windsor EV:u,Gloster:u,Majestor:u,M9:m,Cyberster:v',
  Volvo: 'S60:s,S90:s,ES90:s,V60:w,V90:w,EX30:u,XC40:u,EX40:u,C40:u,XC60:u,XC90:u,EX90:u',
  Polestar: 'Polestar 2:s,Polestar 3:u,Polestar 4:u',
  // ---- USA ----
  Ford: 'Figo:h,Fiesta:h,Focus:h,Aspire:s,Mustang:c,EcoSport:u,Puma:u,Kuga:u,Escape:u,Bronco Sport:u,Bronco:u,Mustang Mach-E:u,Explorer:u,Endeavour:u,Everest:u,Expedition:u,Transit:m,Ranger:p,Maverick:p,F-150:p,F-150 Lightning:p,Super Duty:p',
  Chevrolet: 'Spark:h,Beat:h,Cruze:s,Malibu:s,Camaro:c,Corvette:c,Trax:u,Trailblazer:u,Equinox:u,Equinox EV:u,Blazer:u,Blazer EV:u,Traverse:u,Tahoe:u,Suburban:u,Colorado:p,Silverado:p,Silverado EV:p',
  GMC: 'Terrain:u,Acadia:u,Yukon:u,Hummer EV:u,Canyon:p,Sierra:p',
  Cadillac: 'CT4:s,CT5:s,Celestiq:s,XT4:u,XT5:u,XT6:u,Optiq:u,Lyriq:u,Escalade:u',
  Buick: 'Envista:u,Encore GX:u,Envision:u,Enclave:u',
  Lincoln: 'Corsair:u,Nautilus:u,Aviator:u,Navigator:u',
  Jeep: 'Avenger:u,Renegade:u,Compass:u,Meridian:u,Cherokee:u,Wrangler:u,Grand Cherokee:u,Wagoneer:u,Grand Wagoneer:u,Gladiator:p',
  Dodge: 'Charger:c,Challenger:c,Hornet:u,Durango:u',
  Chrysler: '300:s,Pacifica:m,Voyager:m',
  Ram: '1500:p,2500:p,3500:p,ProMaster:m',
  Tesla: 'Model 3:s,Model S:s,Roadster:v,Model Y:u,Model X:u,Cybertruck:p',
  Rivian: 'R1S:u,R2:u,R3:u,R1T:p',
  Lucid: 'Air:s,Gravity:u',
  // ---- China, Vietnam ----
  BYD: 'Seagull:h,Dolphin:h,Qin Plus:s,Seal:s,Han:s,Atto 3:u,Song Plus:u,Sealion 7:u,Tang:u,eMAX 7:m,Shark:p',
  Geely: 'Geometry C:h,Emgrand:s,Coolray:u,EX5:u,Monjaro:u',
  Chery: 'Arrizo 8:s,Tiggo 4:u,Omoda 5:u,Tiggo 7:u,Tiggo 8:u',
  'Great Wall (GWM)': 'Haval Jolion:u,Haval H6:u,Tank 300:u,Poer:p',
  NIO: 'ET5:s,ET7:s,ES6:u,EC6:u,ES8:u',
  XPeng: 'P7:s,G6:u,G9:u,X9:m',
  'Li Auto': 'L6:u,L7:u,L9:u,MEGA:m',
  Zeekr: '007:s,001:w,7X:u,X:u',
  VinFast: 'VF 3:h,VF 5:u,VF 6:u,VF 7:u,VF 8:u,VF 9:u',
  // ---- Hypercars ----
  Bugatti: 'Chiron:c,Tourbillon:c',
}

export const POPULAR_IN_INDIA = ['Maruti Suzuki', 'Hyundai', 'Tata', 'Mahindra', 'Kia', 'Toyota', 'Honda', 'Skoda', 'Volkswagen', 'MG', 'Renault', 'Nissan']

export const BRANDS = Object.keys(RAW).sort((a, b) => a.localeCompare(b))

const cache = {}
export function modelsOf(brand) {
  if (!RAW[brand]) return []
  if (!cache[brand]) cache[brand] = RAW[brand].split(',').map((s) => {
    const i = s.lastIndexOf(':')
    return { name: s.slice(0, i), body: s.slice(i + 1) }
  })
  return cache[brand]
}

export const MODEL_COUNT = BRANDS.reduce((n, b) => n + modelsOf(b).length, 0)

export const BODIES = {
  h: { name: 'Hatchback', size: 'hatch' },
  s: { name: 'Sedan', size: 'sedan' },
  c: { name: 'Coupe / sports', size: 'sedan' },
  v: { name: 'Convertible', size: 'sedan' },
  w: { name: 'Wagon / estate', size: 'sedan' },
  u: { name: 'SUV / crossover', size: 'suv' },
  m: { name: 'MPV / van', size: 'suv' },
  p: { name: 'Pickup', size: 'suv' },
}

// How the 3D stand-in is proportioned for each body type:
// body scale (x width, y height, z length), wheel scale, extra ride height (m)
export const SHAPES = {
  h: { s: [0.94, 1.08, 0.86], wheel: 0.92, lift: 0.01 },
  s: { s: [0.97, 1.05, 1.05], wheel: 0.96, lift: 0.01 },
  c: { s: [1, 1, 1], wheel: 1, lift: 0 },
  v: { s: [1, 0.97, 0.98], wheel: 1, lift: 0 },
  w: { s: [0.97, 1.08, 1.09], wheel: 0.96, lift: 0.01 },
  u: { s: [1.02, 1.17, 1.03], wheel: 1.1, lift: 0.09 },
  m: { s: [1.0, 1.21, 1.08], wheel: 1.02, lift: 0.07 },
  p: { s: [1.03, 1.16, 1.2], wheel: 1.12, lift: 0.12 },
}
