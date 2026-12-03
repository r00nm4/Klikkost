export default function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-slate-50"
    >
      {/* Subtle base mesh gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(110,231,183,0.22),transparent_50%),radial-gradient(ellipse_at_top_right,rgba(186,230,253,0.24),transparent_50%),radial-gradient(ellipse_at_bottom_right,rgba(153,246,228,0.22),transparent_55%)]" />

      {/* Top-left emerald ambient orb */}
      <div className="absolute -left-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-emerald-300/35 blur-3xl sm:h-[34rem] sm:w-[34rem]" />

      {/* Top-right soft sky orb */}
      <div className="absolute -right-24 top-12 h-[24rem] w-[24rem] rounded-full bg-sky-200/25 blur-3xl sm:h-[30rem] sm:w-[30rem]" />

      {/* Center-bottom teal orb */}
      <div className="absolute -bottom-32 left-1/3 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-teal-200/30 blur-3xl sm:h-[32rem] sm:w-[32rem]" />

      {/* Bottom-right soft emerald orb */}
      <div className="absolute -bottom-20 -right-16 h-[22rem] w-[22rem] rounded-full bg-emerald-200/30 blur-3xl" />
    </div>
  );
}
