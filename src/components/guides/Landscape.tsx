/** Lagos Lagoon, a cable-stayed bridge and the city skyline. */
export function Landscape() {
  return (
    <svg viewBox="0 0 720 130" className="mt-5 block w-full rounded-xl" aria-hidden="true">
      <defs>
        <linearGradient id="evening" x2="0" y2="1">
          <stop stopColor="#142d42"/>
          <stop offset="1" stopColor="#517d85"/>
        </linearGradient>
        <pattern id="office" width="7" height="9" patternUnits="userSpaceOnUse">
          <rect width="7" height="9" fill="#103746"/>
          <rect width="4" height="5" x="1" y="2" fill="#cfead8" opacity=".34"/>
        </pattern>
      </defs>
      <rect width="720" height="130" fill="url(#evening)"/>
      <circle cx="515" cy="69" r="44" fill="#ffd996"/>
      <path d="M0 94Q120 28 246 88T460 81T720 72V130H0" fill="#1e7a74" opacity=".72"/>
      {[28,46,54,30,73,55,33,44,68,39,51,33,55,42,29,39,24,32,55,37,29,45,63,38,23,26].map((h,i) => (
        <rect key={i} x={i*28} y={109-h} width={i%3===0?28:20} height={h} fill={i%3===1?"url(#office)":"#103746"}/>
      ))}
      <path d="M0 102H720V130H0" fill="#103b4e"/>
      <path d="M0 81Q310 68 720 88" stroke="#142630" strokeWidth="9" fill="none"/>
      <path d="M0 76Q310 63 720 83" stroke="#a3d8d1" strokeWidth="2" fill="none"/>
      {[60,170,306,455,593,680].map(x=><path key={x} d={`M${x} 77v28`} stroke="#132b39" strokeWidth="7" />)}
      {[1,2,3,4,5,6,7,8].map(i=><path key={i} d={`M${306-16*i} 74L306 ${i*5-1}L${306+16*i} 74`} stroke="#d4eadb" strokeWidth="1.1" fill="none"/>)}
      <path d="M293 78L306 5L318 78" stroke="#bce3d6" strokeWidth="5" fill="none"/>
      <path d="M64 113h85m22 8h56m127-12h70m43 6h59m-42 7h88m77-10h35" stroke="#55d8ac" opacity=".65" strokeWidth="2"/>
      <path d="M445 101h67l-10 8h-46z" fill="#ffb63d"/><path d="M457 99l5-8h29l8 8z" fill="#c6d9cd"/>
      <path d="M563 22q6 -3 12 4q4 -7 12 -5m-39 13q4 -2 9 2q4 -5 9 -3" fill="none" stroke="#fff5df" strokeWidth="2" opacity=".75"/>
    </svg>
  );
}
