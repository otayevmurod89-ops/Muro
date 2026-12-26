import { film } from "./film"; import * as THREE from "three"; import { mummy, pharaoh } from "./pharaoh_cast"; import { place, shoot, sun } from "./kit";
const L = (c: any) => { c.env("park", 0.8); sun(c, "#fff", 3, [0.4, 0.6, 0.8], 4); c.scene.background = new THREE.Color("#8899aa"); };
film([
  { id: "m", cue: 0, make: (c: any) => { L(c); const y = place(c, mummy(), -0.6, 0, 0), z = place(c, mummy(), 0.7, 0, 0); (window as any).console.log(JSON.stringify((window as any).mummyInfo)); y.pose({}); z.pose({ R: { at: [-0.2, 1.52, 0.3], fingers: [0, 1, 0.1], palm: [0, 0, 1], curl: 0.2, pole: [-0.5, -1, 0] } }); return (t: number) => shoot(c, t, 0, [0, 1.2, 4.5], [0, 1.2, 4.5], [0, 1, 0], [0, 1, 0], 45, 45, 0); } },
  { id: "p", cue: 5, make: (c: any) => { L(c); const y = place(c, pharaoh(), 0, 0, 0); console.log(JSON.stringify((window as any).pharaohInfo)); return (t: number, u: number, f: number) => { y.pose({ face: { blink: [0, 0.7, 1, 1.3][f % 4], smile: f % 8 > 3 ? 1.2 : 0 } }); shoot(c, t, 0, [0, 1.7, 0.75], [0, 1.7, 0.75], [0, 1.66, 0], [0, 1.66, 0], 28, 28, 0); }; } },
] as any, ["mason1", "regalia", "mummy"], ["mummy","mummy_n"]);
