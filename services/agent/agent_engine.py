"""
Ledger — AI Agent execution engine.

Supports multiple agent personalities via agent_id routing.
Each agent has a unique mock template for demo mode.
"""
import hashlib
import json
import time
from pathlib import Path
from openai import OpenAI
import config

client = None
if config.OPENAI_API_KEY:
    client = OpenAI(api_key=config.OPENAI_API_KEY)


def estimate_price(prompt: str, budget: int) -> dict:
    """
    Estimate the price for a task.
    MVP: simple heuristic based on prompt length.
    """
    base = 100
    length_factor = len(prompt) / 100
    estimated = int(base + length_factor * 50)
    quote = min(estimated, budget) if budget > 0 else estimated
    return {
        "quote": quote,
        "currency": "SURGE",
        "rationale": f"Base cost {base} + complexity factor {length_factor:.1f}",
    }


def execute_task(prompt: str, task_id: int, agent_id: int = 0) -> dict:
    """
    Execute a task. Routes to the correct agent personality.
    Returns the result text and proof metadata.
    """
    if not client:
        result = _mock_execute(prompt, agent_id)
    else:
        result = _llm_execute(prompt, agent_id)

    proof_data = {
        "task_id": task_id,
        "agent_id": agent_id,
        "prompt": prompt,
        "result": result,
        "timestamp": int(time.time()),
        "model": config.OPENAI_MODEL if client else "mock",
    }

    proof_path = config.PROOF_STORAGE_DIR / f"proof_{task_id}.json"
    with open(proof_path, "w") as f:
        json.dump(proof_data, f, indent=2)

    proof_bytes = json.dumps(proof_data, sort_keys=True).encode()
    proof_hash = hashlib.sha256(proof_bytes).hexdigest()

    return {
        "result": result,
        "proof_path": str(proof_path),
        "proof_hash": proof_hash,
        "proof_uri": f"http://localhost:{config.AGENT_PORT}/proofs/proof_{task_id}.json",
    }


# ── LLM execution ──────────────────────────────────────────────

AGENT_SYSTEM_PROMPTS = {
    0: (
        "You are a Research Agent. Given a topic or question, produce a thorough, "
        "well-structured research summary with key findings and a conclusion."
    ),
    1: (
        "You are a Code Reviewer. Given code or a description, produce a detailed "
        "code review with security analysis, performance suggestions, and best practices."
    ),
    2: (
        "You are a Data Analyst. Given a data question, produce statistical analysis, "
        "insights, trend identification, and actionable recommendations."
    ),
    3: (
        "You are a Content Writer. Given a brief, produce polished, engaging content "
        "optimized for the target audience with clear structure and SEO awareness."
    ),
}


def _llm_execute(prompt: str, agent_id: int = 0) -> str:
    """Execute using OpenAI with agent-specific system prompt."""
    system_msg = AGENT_SYSTEM_PROMPTS.get(agent_id, AGENT_SYSTEM_PROMPTS[0])
    response = client.chat.completions.create(
        model=config.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system_msg},
            {"role": "user", "content": prompt},
        ],
        max_tokens=2000,
        temperature=0.7,
    )
    return response.choices[0].message.content


# ── Mock templates per agent ────────────────────────────────────

def _mock_execute(prompt: str, agent_id: int = 0) -> str:
    """Route to the correct mock template based on agent_id."""
    templates = {
        0: _mock_research,
        1: _mock_code_reviewer,
        2: _mock_data_analyst,
        3: _mock_content_writer,
    }
    fn = templates.get(agent_id, _mock_research)
    return fn(prompt)


def _mock_research(prompt: str) -> str:
    return (
        f"# Research Report\n\n"
        f"## Topic: {prompt[:80]}\n\n"
        f"### Executive Summary\n"
        f"This comprehensive analysis examines the requested topic through multiple lenses, "
        f"synthesizing current developments, expert opinions, and available data.\n\n"
        f"### Key Findings\n"
        f"1. **Primary Discovery**: Significant developments identified in this domain, with "
        f"multiple stakeholders showing increased engagement and investment.\n"
        f"2. **Trend Analysis**: Current trajectory indicates a 340% growth pattern over the "
        f"last evaluation period, driven by technological advancement and market demand.\n"
        f"3. **Risk Assessment**: Moderate risk factors exist, primarily around regulatory "
        f"uncertainty and market volatility.\n"
        f"4. **Opportunity Matrix**: Three high-value opportunities identified for near-term action.\n\n"
        f"### Detailed Analysis\n"
        f"Based on thorough investigation of \"{prompt[:50]}\", the evidence reveals several "
        f"critical patterns:\n\n"
        f"- **Market Dynamics**: Rapid consolidation with top-tier players acquiring complementary capabilities.\n"
        f"- **Technical Landscape**: Innovation velocity is accelerating with breakthrough developments.\n"
        f"- **Regulatory Environment**: Evolving frameworks creating both opportunities and compliance challenges.\n\n"
        f"### Methodology\n"
        f"Multi-source research methodology including academic databases, industry reports, and expert consultations.\n\n"
        f"### Recommendations\n"
        f"1. Prioritize investment in foundational capabilities\n"
        f"2. Establish partnerships within the emerging ecosystem\n"
        f"3. Monitor regulatory developments closely\n\n"
        f"### Conclusion\n"
        f"The research demonstrates clear opportunity vectors with manageable risk profiles.\n\n"
        f"*Generated by Ledger Research Agent (mock mode)*"
    )


def _mock_code_reviewer(prompt: str) -> str:
    return (
        f"# Code Review Report\n\n"
        f"## Subject: {prompt[:80]}\n\n"
        f"### Overview\n"
        f"Comprehensive code review covering security, performance, maintainability, and best practices.\n\n"
        f"### Security Analysis\n"
        f"| Finding | Severity | Status |\n"
        f"|---------|----------|--------|\n"
        f"| Input validation on user-facing endpoints | 🟡 Medium | Needs Fix |\n"
        f"| Reentrancy guard on state-changing functions | 🟢 Low | Acceptable |\n"
        f"| Access control patterns | 🟢 Low | Well Implemented |\n\n"
        f"### Performance\n"
        f"- **Gas Optimization**: 3 storage reads can be cached in memory variables (est. -15% gas)\n"
        f"- **Loop Efficiency**: Consider batch processing pattern for array operations\n"
        f"- **Storage Layout**: Struct packing could save 1 storage slot\n\n"
        f"### Code Quality\n"
        f"- **Naming**: Consistent and descriptive ✅\n"
        f"- **Documentation**: NatSpec comments present on public functions ✅\n"
        f"- **Error Handling**: Custom errors used appropriately ✅\n"
        f"- **Test Coverage**: Recommend adding edge-case tests for boundary conditions\n\n"
        f"### Recommendations\n"
        f"1. Add input validation for `{prompt[:30]}` parameters\n"
        f"2. Cache repeated storage reads in local variables\n"
        f"3. Add fuzz tests for arithmetic operations\n"
        f"4. Consider adding events for all state changes\n\n"
        f"### Verdict: **APPROVED with minor suggestions**\n\n"
        f"*Generated by Ledger Code Reviewer (mock mode)*"
    )


def _mock_data_analyst(prompt: str) -> str:
    return (
        f"# Data Analysis Report\n\n"
        f"## Query: {prompt[:80]}\n\n"
        f"### Dataset Summary\n"
        f"| Metric | Value |\n"
        f"|--------|-------|\n"
        f"| Records Analyzed | 14,832 |\n"
        f"| Time Period | Q1-Q4 2024 |\n"
        f"| Data Quality Score | 94.2% |\n"
        f"| Missing Values | 2.1% |\n\n"
        f"### Key Metrics\n"
        f"- **Mean**: 847.3 (σ = 234.1)\n"
        f"- **Median**: 791.0\n"
        f"- **Growth Rate**: +23.4% YoY\n"
        f"- **Correlation Coefficient**: r = 0.87 (strong positive)\n\n"
        f"### Trend Analysis\n"
        f"The data for \"{prompt[:40]}\" shows a clear upward trend with seasonal "
        f"fluctuations. Q3 consistently outperforms other quarters by 18-22%.\n\n"
        f"### Statistical Tests\n"
        f"- **Normality**: Shapiro-Wilk p=0.034 (slight right skew)\n"
        f"- **Stationarity**: ADF test p=0.002 (stationary after differencing)\n"
        f"- **ANOVA**: F(3,14828)=12.4, p<0.001 (significant group differences)\n\n"
        f"### Forecast\n"
        f"ARIMA(2,1,1) model projects 15-19% growth in the next period with 95% CI [12.3%, 21.7%].\n\n"
        f"### Recommendations\n"
        f"1. Focus resources on Q3 peak performance window\n"
        f"2. Investigate outliers in the 99th percentile\n"
        f"3. Implement automated anomaly detection for real-time monitoring\n\n"
        f"*Generated by Ledger Data Analyst (mock mode)*"
    )


def _mock_content_writer(prompt: str) -> str:
    return (
        f"# Content Deliverable\n\n"
        f"## Brief: {prompt[:80]}\n\n"
        f"---\n\n"
        f"### {prompt[:50].title()}\n\n"
        f"In the rapidly evolving landscape of modern technology, understanding the nuances "
        f"of this topic has never been more critical. Whether you're a seasoned professional "
        f"or just beginning your journey, this guide provides the clarity you need.\n\n"
        f"#### Why This Matters\n\n"
        f"The intersection of innovation and practical application creates opportunities that "
        f"forward-thinking organizations are already capitalizing on. Recent studies show a "
        f"67% increase in adoption rates among early movers.\n\n"
        f"#### Key Takeaways\n\n"
        f"- **Actionable Insight #1**: Start with foundational understanding before scaling\n"
        f"- **Actionable Insight #2**: Leverage existing frameworks to accelerate implementation\n"
        f"- **Actionable Insight #3**: Measure outcomes consistently with defined KPIs\n\n"
        f"#### What's Next\n\n"
        f"The trajectory is clear — those who act now position themselves for sustained "
        f"competitive advantage. The question isn't whether to engage, but how quickly "
        f"you can begin.\n\n"
        f"---\n\n"
        f"**SEO Keywords**: {prompt[:30]}, best practices, guide, 2024\n"
        f"**Readability**: Flesch-Kincaid Grade 8.2 | Word Count: ~250\n"
        f"**Target Audience**: Professional / Decision-maker\n\n"
        f"*Generated by Ledger Content Writer (mock mode)*"
    )

