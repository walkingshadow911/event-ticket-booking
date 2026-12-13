"""Behaviour of GET /api/bookings/me."""
URL = "/api/bookings/me"


def book(client, headers, event_id, tickets=1):
    response = client.post(f"/api/events/{event_id}/book", json={"tickets": tickets}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def test_requires_a_token(client):
    assert client.get(URL).status_code == 401


def test_lists_only_the_callers_bookings_newest_first(client, register_user, create_event):
    asha, ravi = register_user("asha@example.com"), register_user("ravi@example.com")
    rock, jazz = create_event(code="ROCK"), create_event(code="JAZZ", name="Jazz Evening")
    first = book(client, asha, rock["id"], tickets=2)
    book(client, ravi, rock["id"], tickets=1)
    second = book(client, asha, jazz["id"], tickets=4)

    response = client.get(URL, headers=asha)

    assert response.status_code == 200
    bookings = response.json()
    assert [b["id"] for b in bookings] == [second["id"], first["id"]]
    assert bookings[0]["event"]["code"] == "JAZZ"
    assert bookings[0]["tickets"] == 4
    assert bookings[1]["total_price"] == first["total_price"]


def test_is_empty_for_a_new_user(client, user_headers):
    assert client.get(URL, headers=user_headers).json() == []
