export const FOOD_SPRITES = [
  ["pizza", "Pizza"], ["taco", "Taco / Wrap"], ["coffee", "Coffee / Pastry"],
  ["burger", "Sandwich / Burger"], ["meal", "Hot Meal"], ["snack", "Snacks"],
] as const;

export type FoodSprite = typeof FOOD_SPRITES[number][0] | "breakfast";

export function cleanFeedText(text: string) {
  return text.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\uFE0F\u200D\u20E3]/gu, "").replace(/\s{2,}/g, " ").trim();
}

export function getFoodSprite(title: string, description?: string | null, tags?: string | null): FoodSprite {
  const text = [title, description, tags].filter(Boolean).join(" ").toLowerCase();
  if (/\b(?:pizza|pepperoni)\b/.test(text)) return "pizza";
  if (/\b(?:tacos?|wraps?|shawarma|burritos?)\b/.test(text)) return "taco";
  if (/\b(?:breakfast|buffets?|pancakes?|morning)\b/.test(text)) return "breakfast";
  if (/\b(?:coffee|teas?|pastr(?:y|ies)|doughnuts?|donuts?|croissants?)\b/.test(text)) return "coffee";
  if (/\b(?:burgers?|sandwich(?:es)?|subs?|sliders?)\b/.test(text)) return "burger";
  if (/\b(?:snacks?|bagels?|samosas?|cookies?|desserts?|bake[ds]?|sweets?|pretzels?|fruit|chips)\b/.test(text)) return "snack";
  return "meal";
}

const art: Record<FoodSprite, { palette: string[]; grid: string[] }> = {
  pizza: { palette: ["#492821","#99502b","#ec8b43","#ffd15b","#ffec92","#e24941","#9a2c32"], grid: [
    "................","..11111111......",".1233333321....",".12344333421....","..13455443321...","..13456444321...","...1344444321...","...134455421....","....1345641.....","....134441......",".....13441......",".....1341.......","......141.......","......11........","................","................"] },
  taco: { palette: ["#502c23","#7b3f31","#92d957","#e8554d","#e79a38","#ffca55","#ffe691"], grid: [
    "................","................","................","......1111......","....11232211....","...1234323241...","..124232423241..",".13445554435431.",".14556556555441.",".15677677655541.",".15565565554541.","..145555544441..","...1444444411...","....1111111.....","................","................"] },
  breakfast: { palette: ["#4b2924","#93603a","#c38242","#efad59","#ffd187","#fff0a8","#ad592e"], grid: [
    "................","................","......111.......",".....16551......","...115555511....","..135557555311..","..145577555541..","...1344444431...","..12333333321...","..145555555541..","...1344444431...","..12333333321...","..145555555541..","...122222221....","....1111111.....","................"] },
  coffee: { palette: ["#403037","#fae4d0","#9aa9b6","#faf9ed","#678499","#754338","#d18a5a"], grid: [
    "................",".......2........","......2..2......",".......22.......","......2.........","....1111111.....","...166666661....","...13333334111..","...133333341241.","...133333341241.","...13333334111..","....1333341.....",".....11111......","..22222222222...","...111111111....","................"] },
  burger: { palette: ["#482923","#a5512d","#e5944a","#ffc96f","#ffe396","#78c650","#e85b50"], grid: [
    "................","................",".....111111.....","...1123333211...","..123434334321..",".1233333433321..",".1222222222221..","..15565556551...",".1666666666661..",".1444444444441..",".1222222222221..","..12333333221...","...111111111....","................","................","................"] },
  meal: { palette: ["#442e39","#faf2db","#b2bbc5","#ffffff","#df454c","#9d303b","#e4a05b"], grid: [
    "................","..........7.....",".........7..7...","........7..7....","..11111711711...",".133333333331...",".124444444421...","..1211111121....","..1244444421....","...14555521.....","...14566521.....","...14444421.....","....122221......",".....1111.......","................","................"] },
  snack: { palette: ["#503026","#92532f","#c27b46","#edac63","#ffd591","#6c3930","#a85a3b"], grid: [
    "................","................",".....111111.....","...1123443211...","..123444644321..","..1346444444321.",".12444446474431.",".13446444444431.",".13444444644431.",".13474464447431.","..1344444444321.","..123446444321..","...1123333211...",".....111111.....","................","................"] },
};

export function PixelFoodSprite({ kind }: { kind: FoodSprite }) {
  const { grid, palette } = art[kind];
  return (
    <svg aria-hidden="true" className="pixel-sprite" viewBox="0 0 16 16" width="32" height="32" shapeRendering="crispEdges">
      {palette.map((fill, color) => (
        <path key={fill} fill={fill} d={grid.flatMap((row, y) =>
          [...row].flatMap((pixel, x) => Number(pixel) === color + 1 ? [`M${x} ${y}h1v1h-1z`] : []),
        ).join("")} />
      ))}
    </svg>
  );
}

export function SpriteSlot({ kind }: { kind: FoodSprite }) {
  return <span className="sprite-slot"><PixelFoodSprite kind={kind} /></span>;
}
