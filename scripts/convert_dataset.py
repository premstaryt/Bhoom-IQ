# Script to download the KisanVaani dataset from Hugging Face and generate src/data/trainingData.ts
import argparse
import json
from datasets import load_dataset

parser = argparse.ArgumentParser(description='Convert HF dataset to trainingData.ts')
parser.add_argument('--limit', type=int, default=2000, help='Number of examples to fetch')
args = parser.parse_args()

def main():
    ds = load_dataset('KisanVaani/agriculture-qa-english-only', split='train')
    limit = min(args.limit, len(ds))
    out = []
    for i, item in enumerate(ds.select(range(limit))):
        q = item.get('question') or item.get('Question') or ''
        a = item.get('answer') or item.get('Answer') or ''
        if not q or not a:
            continue
        out.append({
            "input": q.strip(),
            "output": a.strip(),
            "category": "crop",
            "language": "en"
        })
    ts_content = "import { TrainingData } from '../utils/aiModel';\n\nexport const trainingData: TrainingData[] = " + json.dumps(out, ensure_ascii=False, indent=2) + ";\n"
    with open('src/data/trainingData.ts', 'w', encoding='utf-8') as f:
        f.write(ts_content)
    print(f'Wrote {len(out)} examples to src/data/trainingData.ts')

if __name__ == '__main__':
    main()
