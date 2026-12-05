"""Official GenLayer Direct Mode execution; external web and LLM responses are mocked."""

from pathlib import Path
import datetime
import hashlib
import json

import pytest
from gltest.direct import VMContext, deploy_contract

ROOT = Path(__file__).resolve().parents[1]
A = "0x" + "1" * 40
B = "0x" + "2" * 40
C = "0x" + "3" * 40
OUTSIDER = "0x" + "4" * 40
BASE = 1795996800  # 2026-11-30 UTC


def sha(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def set_time(vm, timestamp: int):
    import genlayer as gl

    date = datetime.datetime.fromtimestamp(timestamp, datetime.timezone.utc).isoformat()
    vm.warp(date)
    gl.message.datetime = date


@pytest.fixture
def env():
    vm = VMContext()
    with vm.activate():
        contract = deploy_contract(ROOT / "contracts/merit_split.py", vm)
        from genlayer import Address

        vm.sender = Address(A)
        set_time(vm, BASE)
        yield vm, contract
        set_time(vm, BASE)


def create(vm, contract, **overrides):
    set_time(vm, BASE)
    values = {
        "title": "Release audit",
        "objective": "Attribute the release work across the roster.",
        "roster_json": json.dumps([A, B]),
        "rubric_json": json.dumps(["Objective met", "Deliverable complete", "Distinct value"]),
        "submission_deadline": BASE + 3600,
        "challenge_seconds": 600,
    }
    values.update(overrides)
    return contract.create_project(
        values["title"],
        values["objective"],
        values["roster_json"],
        values["rubric_json"],
        values["submission_deadline"],
        values["challenge_seconds"],
    )


def test_version_is_stable(env):
    _, contract = env
    assert contract.get_version() == "meritsplit.v2"


def test_create_project_stores_config_and_lists_it(env):
    vm, contract = env
    project_id = create(vm, contract)
    assert project_id.startswith("msp_")
    stored = json.loads(contract.get_project(project_id))
    assert stored["id"] == project_id
    assert stored["state"] == "collecting"
    assert stored["config"]["roster"] == sorted([A, B])
    assert stored["config"]["weights"] == [2, 2, 1]
    assert stored["config"]["schema"] == "meritsplit.v2"
    assert stored["config_hash"] == sha(
        json.dumps(stored["config"], sort_keys=True, separators=(",", ":"), ensure_ascii=True)
    )
    assert json.loads(contract.list_projects(0, 10)) == [project_id]


def test_create_project_rejects_invalid_roster(env):
    vm, contract = env
    with pytest.raises(Exception, match="two_to_five"):
        create(vm, contract, roster_json=json.dumps([A]))
    with pytest.raises(Exception, match="duplicate"):
        create(vm, contract, roster_json=json.dumps([A, A]))


def test_create_project_rejects_invalid_rubric(env):
    vm, contract = env
    with pytest.raises(Exception, match="three_criteria"):
        create(vm, contract, rubric_json=json.dumps(["only one"]))
    with pytest.raises(Exception, match="invalid_text"):
        create(vm, contract, rubric_json=json.dumps(["one", "   ", "three"]))


def test_create_project_rejects_deadlines_outside_protocol_limits(env):
    vm, contract = env
    with pytest.raises(Exception, match="invalid_deadlines"):
        create(vm, contract, submission_deadline=BASE + 30)
    with pytest.raises(Exception, match="invalid_deadlines"):
        create(vm, contract, submission_deadline=BASE + 604801)
    with pytest.raises(Exception, match="invalid_deadlines"):
        create(vm, contract, challenge_seconds=60)


def test_create_project_rejects_ambiguous_text_and_urls(env):
    vm, contract = env
    with pytest.raises(Exception, match="invalid_text"):
        create(vm, contract, title="   ")
    from genlayer import Address

    vm.sender = Address(B)
    project_id = create(vm, contract)
    with pytest.raises(Exception, match="invalid_text"):
        contract.submit_contribution(project_id, "claim", "http://example.org/a.txt", "a" * 64)


def test_list_projects_pages(env):
    vm, contract = env
    first = create(vm, contract)
    set_time(vm, BASE + 700)
    second = create(vm, contract)
    assert json.loads(contract.list_projects(0, 1)) == [first]
    assert json.loads(contract.list_projects(1, 1)) == [second]
    with pytest.raises(Exception, match="invalid_page"):
        contract.list_projects(0, 51)


def test_contribution_requires_roster_membership_and_open_window(env):
    vm, contract = env
    project_id = create(vm, contract)
    from genlayer import Address

    vm.sender = Address(OUTSIDER)
    with pytest.raises(Exception, match="named_contributor_only"):
        contract.submit_contribution(project_id, "claim", "https://example.org/a.txt", "a" * 64)

    vm.sender = Address(B)
    item_id = contract.submit_contribution(
        project_id, "Second contribution", "https://example.org/b.txt", "b" * 64
    )
    assert item_id.startswith("msc_")
    with pytest.raises(Exception, match="immutable"):
        contract.submit_contribution(project_id, "again", "https://example.org/b.txt", "b" * 64)

    vm.sender = Address(A)
    contract.submit_contribution(project_id, "First contribution", "https://example.org/a.txt", "a" * 64)
    set_time(vm, BASE + 3600)
    with pytest.raises(Exception, match="submissions_closed"):
        contract.submit_contribution(project_id, "late", "https://example.org/a.txt", "c" * 64)


def test_assessment_requires_every_contribution(env):
    vm, contract = env
    project_id = create(vm, contract)
    vm.sender = Address(B)
    contract.submit_contribution(project_id, "Second contribution", "https://example.org/b.txt", "b" * 64)
    set_time(vm, BASE + 3600)
    with pytest.raises(Exception, match="missing_contributions"):
        contract.assess_project(project_id)
    with pytest.raises(Exception, match="unknown_project"):
        contract.get_project("msp_" + "0" * 64)


def test_unknown_project_raises_on_write(env):
    vm, contract = env
    with pytest.raises(Exception, match="unknown_project"):
        contract.submit_contribution("msp_" + "0" * 64, "claim", "https://example.org/a.txt", "a" * 64)
