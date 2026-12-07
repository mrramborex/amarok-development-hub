// Candidates are not permission grants. Only explicitly cleared, same-origin provider images may render.
export function approvedPreview(asset){
 if(!asset||asset.provenance!=='approved-for-display'||typeof asset.imageCandidate!=='string')return null;
 try{const u=new URL(asset.imageCandidate);return u.origin==='https://samsobjectfinder.com'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.startsWith('/images/')&&/\.(jpg|jpeg|png|webp)$/i.test(u.pathname)?u.href:null;}catch{return null;}
}
