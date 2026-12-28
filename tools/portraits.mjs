// node tools/play.mjs tools/portraits.mjs : renders the portrait and weapon pictures used by the menus from the full-detail models
import fs from 'node:fs';import {ANIMAL_IDS,WEAPON_IDS} from '../public/shared/data.js';
export default async({open})=>{const p=await open({w:900,h:640,q:'low',offline:true});for(const k of[...ANIMAL_IDS.map(a=>'face/'+a),...WEAPON_IDS.map(w=>'gun/'+w)]){const u=await p.evaluate(k=>mv.icon(k,1),k);fs.writeFileSync(`public/assets/${k.replace('/','_')}.webp`,Buffer.from(u.split(',')[1],'base64'))}};
