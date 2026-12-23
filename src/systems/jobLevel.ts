/** 打工等級：依上班次數 */
export const JOB_LEVELS = [0, 3, 8, 15, 25]
export const jobLevel = (shifts: number) => JOB_LEVELS.filter((n) => shifts >= n).length
export const nextLevelAt = (shifts: number) => JOB_LEVELS.find((n) => shifts < n)
/** 每升一級，薪水多 10% */
export const payRate = (lv: number) => 1 + (lv - 1) * 0.1
export const UNIFORM_LEVEL = 3
/** 升到 Lv3 拿到的制服 */
export const UNIFORMS: Record<string, string> = { barista: 'hatBarista', cashier: 'neckApron', chef: 'hatChef', bartender: 'neckBartender', baker: 'hatBaker', florist: 'neckFlorist', scooper: 'hatScoop', photographer: 'hatFlash', bathkeeper: 'neckHappi', stargazer: 'hatNightcap' }
