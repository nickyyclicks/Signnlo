// Logo direction "a" (broadcast arches) until the owner picks one. Change LOGO to "b" or "c" to switch.
export const LOGO = "a";
export function Logo({ className = "sg-sidenav__logo", onBroadcast = false }: { className?: string; onBroadcast?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={`/brand/${LOGO}-lockup${onBroadcast ? "-on-broadcast" : ""}.svg`} alt="Signnlo" width={106} height={30} />;
}
