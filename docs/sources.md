[AI LAD 2.0](../README.md) / Sources and acknowledgments

# Project material and attribution

Dhanush Pavan built AI LAD 2.0. This repository includes original application code, architecture diagrams, a captured walkthrough and standalone teaching examples. Screenshots come from a local workspace populated with masked historical samples. The notes and priorities in the walkthrough illustrate an analyst's workflow.

## Loghub

The demo uses [Loghub](https://github.com/logpai/loghub), specifically the [Windows](https://github.com/logpai/loghub/tree/master/Windows), [OpenSSH](https://github.com/logpai/loghub/tree/master/OpenSSH) and [Apache](https://github.com/logpai/loghub/tree/master/Apache) samples.

Jieming Zhu, Shilin He, Pinjia He, Jinyang Liu and Michael R. Lyu. *Loghub: A Large Collection of System Log Datasets for AI-driven Log Analytics*. ISSRE, 2023. [License notice](../demo/LOGHUB-LICENSE.txt).

For this educational demonstration, identifiers were masked and timestamps normalized. The OpenSSH sample omits its year. The chart in the header bins the 2,000 sample timestamps into 60 equal intervals. The repository includes no downloadable source log files.

## AIT

Max Landauer, Florian Skopik, Maximilian Frank, Wolfgang Hotwagner, Markus Wurzenberger and Andreas Rauber. [AIT Log Data Set V2.0](https://zenodo.org/records/5789064), 2022. [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

The evaluation presents aggregate measurements of AI LAD on selected captures from this research testbed. The original logs, labels and capture files are omitted.

## Model and software

- [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) supplies sentence embeddings. [scikit-learn](https://scikit-learn.org/) supplied training and comparison tools.
- The optional local explanation workflow uses [Qwen2.5-1.5B-Instruct in 4-bit MLX format](https://huggingface.co/mlx-community/Qwen2.5-1.5B-Instruct-4bit). Cloud explanations use a separately configured provider through [OpenRouter](https://openrouter.ai/).
- The interface uses [React](https://react.dev/), [Lucide](https://lucide.dev/), [Inter](https://rsms.me/inter/) and map geometry from [World Atlas](https://github.com/topojson/world-atlas). The backend uses [FastAPI](https://fastapi.tiangolo.com/).
- [Railway](https://railway.com/) hosts the application and [Supabase](https://supabase.com/) provides PostgreSQL.

All third-party names, marks, datasets, model files and software remain subject to their respective terms.
