const skies={travel:['#d8e5e5','#28444c','#da8b5f'],see:['#dde5df','#354e46','#a74837'],food:['#e9dcbd','#664734','#bd6145'],shop:['#e8e0c8','#564b48','#a74837']};
export function artFor(type,name,mode=''){
 const [paper,ink,stamp]=skies[type]||skies.see;
 const sky=`<defs><pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".55" opacity=".23" fill="${ink}"/></pattern></defs><path fill="${paper}" d="M0 0h320v190H0z"/><circle cx="248" cy="46" r="25" fill="${stamp}"/><path d="m0 112 53-45 36 23 54-54 44 44 50-22 83 51v81H0Z" fill="${ink}" opacity=".24"/><path fill="url(#dots)" d="M0 0h320v190H0z"/>`;
 let scene='';
 if(type==='travel'){
  if(/flight/i.test(mode+name))scene=`<path d="m60 105 69-6l-28-31 14-1 51 29 65-3c15-1 22 3 32 8-17 7-37 12-72 13l-56 29-16 1 30-29-54 2-15 8-11-2 7-11z" fill="${ink}"/><path d="M14 146h169m60 0h57M26 158h268" stroke="${ink}" opacity=".45"/>`;
  else scene=`<path d="M54 83h127c25 0 44 17 66 40H29v-14c0-14 11-26 25-26Z" fill="${ink}"/><path d="M51 93h100v13H46v-6zM165 93h14c15 0 27 7 38 15h-52Z" fill="${paper}"/><path d="M36 117h193" stroke="${stamp}" stroke-width="4"/><path d="M18 132h269m-263 7h250M70 146h171" stroke="${ink}" stroke-width="2" opacity=".48"/>`;
 }else if(type==='food'){
  if(/coffee|café|cake|pastr|gelato|dessert|ashiyu|vanilla|sweets|paradi/i.test(name))scene=`<ellipse cx="147" cy="145" rx="91" ry="14" fill="${ink}" opacity=".23"/><path d="M88 99h101v31q-5 19-44 19-38 0-50-22z" fill="${ink}"/><path d="M183 105h18q27 2 14 20-6 8-26 7" fill="none" stroke="${ink}" stroke-width="7"/><path d="M124 86c-18-17 18-23 5-39m22 34c-12-12 12-17 7-30" fill="none" stroke="#fff4d9" stroke-width="3"/>`;
  else scene=`<path d="M63 106h177q-12 48-86 49-69-1-91-49Z" fill="${ink}"/><ellipse cx="151" cy="106" rx="88" ry="18" fill="${paper}" stroke="${ink}" stroke-width="4"/><ellipse cx="152" cy="107" rx="70" ry="11" fill="${stamp}"/><path d="M117 84c-19-14 17-23 7-36m32 36c-12-14 22-27 11-39" fill="none" stroke="#fff7e4" stroke-width="3"/><path d="m154 124 109-60m-101 63 111-52" stroke="${ink}" stroke-width="3"/>`;
 }else if(type==='shop'){
  scene=`<path d="m59 105 27-36h144l31 36H59zM77 107h168v54H77z" fill="${ink}"/><path d="M91 107h141v14H91z" fill="${stamp}"/><path d="M111 123h34v38h-34zM161 123h28v34h-28zM199 123h25v34h-25z" fill="${paper}"/><path d="M86 67h148" stroke="${ink}" stroke-width="4"/>`;
 }else{
  scene=`<path d="m48 111 22-28h178l27 28H48zM75 113h169v52H75z" fill="${ink}"/><path d="M96 118h125v22H96z" fill="${stamp}"/><path d="M111 119v21m28-21v21m30-21v21m28-21v21" stroke="${paper}"/><path d="M92 147h130m-130 7h130" stroke="${paper}" stroke-width="2"/><circle cx="62" cy="130" r="6" fill="${stamp}"/><circle cx="258" cy="130" r="6" fill="${stamp}"/>`;
 }
 const raw=`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="190" viewBox="0 0 320 190">${sky}${scene}<path d="M8 8h304v174H8z" fill="none" stroke="${ink}" opacity=".45"/></svg>`;
 return 'data:image/svg+xml,'+encodeURIComponent(raw);
}
