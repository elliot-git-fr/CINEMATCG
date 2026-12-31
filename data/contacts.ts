export const exclusive = "ct-duo";
export const referralGoals = [
  { target: 1, amount: 50 },
  { target: 3, amount: 100, card: exclusive },
  { target: 5, amount: 250 },
];
export type ContactList = {
  notices: {
    id: number;
    actor: string;
    kind: "joined" | "active" | "accepted";
  }[];
  incoming: string[];
  outgoing: string[];
  friends: string[];
  referrals: number;
};
export type Portrait = {
  name: string;
  films: number;
  variants: number;
  duplicates: number;
  showcase: string[];
};
