// Amarok Terrain Engine — provisional north-up calibration.
export const chernarus=Object.freeze({id:'chernarusplus',targetVersion:'1.30',width:15360,height:15360,imageWidth:2048,imageHeight:2048,imageRevision:'1.23',imageCommit:'ebfb740a591cc082d352b953097f2e8dafb26608',imageBlob:'2baabefadd19f3604dd4a02ee219e12df913222d',imagePath:'CETool/ChernarusPlus/map.png',license:'ADPL-SA',calibrationStatus:'provisional',imageryEnabled:false});
function extent(t){if(!t||![t.width,t.height].every(v=>Number.isFinite(v)&&v>0))throw new RangeError('Invalid terrain extent');}
export function inBounds(p,t=chernarus){extent(t);return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=0&&p.x<=t.width&&p.z>=0&&p.z<=t.height;}
export function worldToNormalized(p,t=chernarus){if(!inBounds(p,t))throw new RangeError('Position outside terrain');return {u:p.x/t.width,v:1-p.z/t.height};}
export function normalizedToWorld(p,t=chernarus){extent(t);if(!p||![p.u,p.v].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw new RangeError('Point outside map');return {x:p.u*t.width,z:(1-p.v)*t.height};}
export function worldDistance(a,b,t=chernarus){if(!inBounds(a,t)||!inBounds(b,t))throw new RangeError('Position outside terrain');return Math.hypot(a.x-b.x,a.z-b.z);}
