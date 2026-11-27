# NeuroDetect AI — Ethical Considerations & Safety Boundaries

## 1. Non-Diagnostic Intended Use
NeuroDetect AI is developed and deployed strictly as an **educational and research screening-support prototype**.
- **NOT A CERTIFIED MEDICAL DEVICE:** It has not been reviewed, cleared, or approved by the United States Food and Drug Administration (FDA), European Medicines Agency (EMA), Central Drugs Standard Control Organisation (CDSCO), or any regulatory body.
- **NO MEDICAL DIAGNOSIS:** The application outputs statistical pattern similarities derived from research datasets. It must never be interpreted as establishing or ruling out Alzheimer's disease, vascular dementia, Lewy body dementia, frontotemporal lobar degeneration, or general neurodegeneration.
- **DISCLAIMER ENFORCEMENT:** Appropriate non-diagnostic disclaimers are permanently embedded on the Home Page, Cognitive Assessment Form, Results Page, and About Page of the application.

---

## 2. Privacy-by-Design Architecture
In compliance with international data privacy principles (e.g., HIPAA Privacy Rule and GDPR Article 9 regarding health data):
1. **Zero External Data Exfiltration:** All data processing, model loading, feature scaling, inference, and explainability calculations execute **100% locally on the host machine**.
2. **No Proprietary Cloud LLM Transmission:** The system introduces no external API keys or cloud AI services (no calls to OpenAI, Google Cloud, AWS, or Azure). User assessment data never leaves local RAM.
3. **No Direct Identifiers Collected:** The application does not solicit, accept, or store patient names, residential addresses, contact numbers, Social Security/National ID numbers, or hospital Medical Record Numbers (MRNs).
4. **No Session Leaks:** The web interface does not cache user assessment inputs across sessions, ensuring complete data isolation between consecutive users.

---

## 3. Algorithmic Bias & Health Equity Considerations

### A. Educational Bias in the MMSE
The Mini-Mental State Examination (MMSE) relies heavily on formal literacy, calculation, and linguistic tasks (e.g., serial 7 subtractions, spelling "WORLD" backwards, copying intersecting pentagons).
- Individuals with fewer years of formal education or non-native language fluency may score lower on the MMSE despite having intact cognitive autonomy.
- Conversely, highly educated individuals possess greater "cognitive reserve," enabling them to achieve normal MMSE scores (28–30) even during early neurodegenerative progression.
- **System Safeguard:** NeuroDetect AI includes educational attainment (`EDUC`) and socioeconomic status (`SES`) directly in the feature vector to adjust for educational baseline variance.

### B. Cohort Representation Limits
The OASIS-2 longitudinal cohort was collected primarily from an English-speaking older adult demographic in the Midwestern United States.
- **Fairness Limitation:** Model weights may not generalize with equal accuracy to diverse global populations, rural communities, or individuals with distinct socioeconomic or dietary backgrounds.
- Users are explicitly warned against extrapolating model outputs across heterogeneous populations without domain-specific re-validation.

---

## 4. Uncertainty Communication & Probability Interpretation

A critical ethical failure in healthcare AI is presenting model classification scores as absolute clinical probabilities.
- **Probability Labeling:** In NeuroDetect AI, output probabilities (e.g., 89% vs. 11%) are strictly labeled as **"Classifier Pattern Similarity Scores"**, representing the fraction of decision trees voting for a given class.
- **No False Reassurance:** A baseline classification pattern is explicitly documented as **not** guaranteeing immunity from neurodegenerative decline.
- **Action Guidance:** Any flagged decline pattern is accompanied by structured guidance recommending comprehensive consultation with a licensed neurologist, geriatrician, or clinical neuropsychologist.

---

## 5. Potential Misuse Vectors & Mitigations

| Potential Misuse Vector | Potential Harm | System Mitigation & Safeguard |
| :--- | :--- | :--- |
| **Self-Diagnosis by Patients** | Patient experiences severe anxiety or cancels medical consultations based on screening outputs. | System repeatedly displays prominent alerts that outputs are purely educational research patterns and cannot diagnose medical illness. |
| **Commercial / Employment Screening** | Employers or insurance underwriters use model outputs to deny coverage or benefits. | Software license explicitly prohibits unauthorized commercial clinical screening or discriminatory underwriting deployment. |
| **Automated Treatment Decision** | Clinicians attempt to prescribe medications based on tool output without clinical review. | Complete absence of medication or prognosis recommendations; technical documentation emphasizes screening-only role. |
