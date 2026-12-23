import { nickname } from "../homeScreen";
/** What fans call a team: "Bulls", "White Sox"; soccer clubs keep their name without the FC, as in "Inter Miami". */
export const callName = (name: string) => / (FC|CF|SC)$/.test(name) ? name.replace(/ (FC|CF|SC)$/, "") : /^(FC|CF) |United$|^LAFC$|City$|^Red Bull|Real Salt|Sporting/.test(name) ? name : nickname(name);
