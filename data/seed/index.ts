import { NetworkDataset, ScenarioMode } from '@/types';
import { generatePatnaDataset } from './patnaData';
import { generateJudgeDemoDataset } from './judgeScenario';

export function loadDataset(mode: ScenarioMode): NetworkDataset {
  if (mode === 'JUDGE_DEMO') {
    return generateJudgeDemoDataset();
  }
  return generatePatnaDataset();
}

export { PATNA_FACILITIES, PATNA_MEDICINES, PATNA_REFERENCE_DATE } from './patnaData';
export { JUDGE_FACILITIES, JUDGE_MEDICINES } from './judgeScenario';
