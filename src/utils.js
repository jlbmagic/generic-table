import FMGofer from "fm-gofer"

const fetchFromFileMaker = async (scriptName, scriptParam) => {
  const result = await FMGofer.PerformScript(scriptName, scriptParam).json()
  return result

}
export { fetchFromFileMaker }