/** Postgres refuses a text value holding `\u0000` (SQLSTATE 22021, TD-190). */
const hasNulCharacter = (text: string): boolean => text.includes("\u0000");

export default hasNulCharacter;
