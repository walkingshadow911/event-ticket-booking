"""Behaviour of GET /api/events/search."""
import pytest

from tests.factories import in_days, iso

URL = "/api/events/search"


@pytest.fixture
def catalogue(create_event):
    create_event(code="ROCK", name="Rock Night", venue="Phoenix Arena, Pune", category="concert",
                 price=49.5, starts_at=iso(in_days(5)))
    create_event(code="TECH", name="Tech Summit", venue="KTPO, Bengaluru", category="conference",
                 price=200, starts_at=iso(in_days(20)))
    create_event(code="CRICKET", name="Cricket Final", venue="Wankhede, Mumbai", category="sports",
                 price=15, starts_at=iso(in_days(40)))
    create_event(code="OLD", name="Old Show", venue="Bal Gandharva, Pune", category="theatre",
                 price=30, starts_at=iso(in_days(-2)))


def search(client, headers, **params):
    response = client.get(URL, params=params, headers=headers)
    assert response.status_code == 200, response.text
    return [event["code"] for event in response.json()]


def test_requires_a_token(client):
    assert client.get(URL).status_code == 401


def test_without_filters_returns_upcoming_events_soonest_first(client, user_headers, catalogue):
    assert search(client, user_headers) == ["ROCK", "TECH", "CRICKET"]


@pytest.mark.parametrize(
    "params, expected",
    [
        ({"name": "rOcK"}, ["ROCK"]),
        ({"name": "summ"}, ["TECH"]),
        ({"venue": "pune"}, ["ROCK"]),
        ({"category": "sports"}, ["CRICKET"]),
        ({"min_price": 20, "max_price": 100}, ["ROCK"]),
        ({"max_price": 15}, ["CRICKET"]),
        ({"min_price": 150}, ["TECH"]),
        ({"venue": "pune", "max_price": 40}, []),
        ({"name": "%"}, []),
    ],
)
def test_filters_by_text_category_and_price(client, user_headers, catalogue, params, expected):
    assert search(client, user_headers, **params) == expected


def test_filters_by_date_range(client, user_headers, catalogue):
    codes = search(client, user_headers, date_from=iso(in_days(10)), date_to=iso(in_days(30)))

    assert codes == ["TECH"]


def test_an_explicit_past_date_from_includes_past_events(client, user_headers, catalogue):
    codes = search(client, user_headers, venue="pune", date_from=iso(in_days(-5)))

    assert codes == ["OLD", "ROCK"]


def test_rejects_an_unknown_category(client, user_headers):
    assert client.get(URL, params={"category": "rave"}, headers=user_headers).status_code == 422
