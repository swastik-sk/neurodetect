"""
Educational Sample Dataset Generator for NeuroDetect AI
Generates an educational demonstration dataset formatted to match the OASIS-2 Longitudinal schema.

NOTICE: This dataset is generated for testing software pipelines, schema validation,
cross-validation, and user interface workflows in academic demonstration environments.
It does not represent real medical patient records.
"""

import csv
import math
import random
from pathlib import Path


def generate_educational_dataset(output_path: Path, n_subjects: int = 75, seed: int = 42) -> None:
    random.seed(seed)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    headers = [
        "Subject ID", "MRI ID", "Group", "Visit", "MR Delay",
        "M/F", "Hand", "Age", "EDUC", "SES", "MMSE", "CDR",
        "eTIV", "nWBV", "ASF"
    ]

    rows = []

    for i in range(1, n_subjects + 1):
        subj_id = f"OAS2_{i:04d}"
        gender = random.choice(["M", "F"])
        hand = "R"
        base_age = random.randint(62, 88)
        educ = random.choice([8, 11, 12, 12, 14, 14, 16, 16, 18, 20])
        
        # SES 1 (highest) to 5 (lowest), with realistic chance of missingness (5%)
        ses_val = random.choices([1, 2, 3, 4, 5, None], weights=[15, 30, 25, 15, 10, 5])[0]
        
        # Cranial volume baseline
        base_etiv = random.randint(1200, 1850) if gender == "M" else random.randint(1100, 1650)
        asf = round(1948 / base_etiv, 3)

        # Baseline group assignment
        # 50% Nondemented, 40% Demented, 10% Converted
        group_type = random.choices(["Nondemented", "Demented", "Converted"], weights=[52, 38, 10])[0]

        n_visits = random.choices([1, 2, 3], weights=[35, 45, 20])[0]
        mr_delay = 0

        # Base brain volume fraction
        if group_type == "Nondemented":
            base_nwbv = random.uniform(0.72, 0.83)
            base_mmse = random.choices([27, 28, 29, 30, 30], weights=[10, 20, 35, 30, 5])[0]
        elif group_type == "Demented":
            base_nwbv = random.uniform(0.66, 0.75)
            base_mmse = random.randint(16, 26)
        else:  # Converted
            base_nwbv = random.uniform(0.70, 0.77)
            base_mmse = random.randint(27, 29)

        for v in range(1, n_visits + 1):
            mri_id = f"{subj_id}_MR{v}"
            if v > 1:
                delay_increment = random.randint(350, 780)
                mr_delay += delay_increment
                current_age = base_age + int(mr_delay / 365)
                # Volumetric atrophy over time
                current_nwbv = max(0.63, base_nwbv - (0.008 * (v - 1)) - random.uniform(0.001, 0.005))
            else:
                current_age = base_age
                current_nwbv = base_nwbv

            if group_type == "Nondemented":
                group_label = "Nondemented"
                cdr = 0.0
                mmse = base_mmse - (1 if random.random() < 0.2 and v > 1 else 0)
            elif group_type == "Demented":
                group_label = "Demented"
                cdr = 0.5 if base_mmse >= 22 else 1.0
                if v > 1 and random.random() < 0.4:
                    cdr = min(2.0, cdr + 0.5)
                mmse = max(14, base_mmse - (v - 1) * random.randint(1, 3))
            else:  # Converted
                group_label = "Converted"
                if v == 1:
                    cdr = 0.0
                    mmse = base_mmse
                else:
                    cdr = 0.5
                    mmse = max(20, base_mmse - (v - 1) * 2)

            # Realistic small chance of missing MMSE (2%)
            if random.random() < 0.02:
                final_mmse = ""
            else:
                final_mmse = str(int(mmse))

            final_ses = "" if ses_val is None else str(ses_val)

            rows.append([
                subj_id,
                mri_id,
                group_label,
                v,
                mr_delay,
                gender,
                hand,
                current_age,
                educ,
                final_ses,
                final_mmse,
                f"{cdr:.1f}",
                base_etiv,
                f"{current_nwbv:.3f}",
                f"{asf:.3f}"
            ])

    with open(output_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(headers)
        writer.writerows(rows)

    print(f"Generated {len(rows)} records across {n_subjects} subjects to {output_path}")


if __name__ == "__main__":
    out_file = Path(__file__).resolve().parent.parent / "data" / "sample" / "educational_oasis_sample.csv"
    generate_educational_dataset(out_file)
