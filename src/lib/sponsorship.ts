export const SPONSOR_URL = "https://arwf.org/4/7e7778bcaa811e5d1ec33c0837f51469";
export const SPONSOR_CLICK_INTERVAL = 2;

export function shouldOpenSponsor(clickNumber: number): boolean {
  return Number.isInteger(clickNumber) && clickNumber > 0 && clickNumber % SPONSOR_CLICK_INTERVAL === 0;
}
