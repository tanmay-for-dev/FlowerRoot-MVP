"""Agent-owner configuration. Only escalate decisions made by built-in checks."""
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Marker = Annotated[str, StringConstraints(min_length=2, max_length=128)]


class Settings(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Rule(Settings):
    name: str = Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9 _-]{0,99}$")
    kind: Literal["phrase", "topic"]
    match: str = Field(min_length=2, max_length=1000)
    action: Literal["review", "block"]
    enabled: bool = Field(default=True, strict=True)


class Policy(Settings):
    purpose: str = Field(default="", max_length=2000)
    rules: list[Rule] = Field(default_factory=list, max_length=30)
    protected_markers: list[Marker] = Field(default_factory=list, max_length=100)
    block_categories: list[Literal["instruction_override", "claimed_authority",
        "prompt_disclosure", "data_forwarding", "data_redirection", "tool_abuse",
        "ambiguous"]] = Field(default_factory=list, max_length=7)

    @model_validator(mode="after")
    def validate_settings(self):
        if len({r.name.casefold() for r in self.rules}) != len(self.rules):
            raise ValueError("Use unique rule names")
        for value in [self.purpose, *self.protected_markers, *(r.match for r in self.rules)]:
            if "\x00" in value:
                raise ValueError("Invalid text")
        return self


class Change(Policy):
    version: str = Field(min_length=1, max_length=100)


def view_policy(settings, version):
    return dict(version=version, **settings.get("input_policy", {}),
                protected_markers=settings.get("protected_markers", []))


def record_match(assessment, rule, content, start, end, origin):
    assessment["findings"].append(dict(
        category="custom_policy", rule=rule["name"], origin=origin,
        recommendation=rule["action"], start=start, end=end,
        evidence=content[start:min(start+120, end)],
        reason="Matched agent rule: " + rule["name"]))
    if assessment["recommendation"] != "block":
        assessment["recommendation"] = rule["action"]


def enforce(assessment, policy, content):
    for match in assessment["context"].pop("policy_matches", []):
        start = content.index(match["evidence"])
        record_match(assessment, policy["rules"][match["index"]], content,
                     start, start + len(match["evidence"]), "gemini")
    if assessment["context"]["status"] == "disabled" and (
            policy.get("purpose") or any(r["kind"] == "topic" for r in policy.get("rules", []))):
        if assessment["recommendation"] != "block":
            assessment["recommendation"] = "review"
            assessment["context"] = dict(status="unavailable", error="policy_requires_gemini")
    for finding in assessment["findings"]:
        if finding["category"] in policy.get("block_categories", []):
            finding["recommendation"] = "block"
        if finding["recommendation"] == "block":
            assessment["recommendation"] = "block"
    return assessment
