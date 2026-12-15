import asyncio
from datetime import datetime, timedelta, timezone
import httpx

BASE_URL = "http://localhost:8000/api"
EMAIL = "admin@campus.edu"
PASSWORD = "Admin@123"  # Update with your actual password
RESOURCE_ID = 1                  # Update with an active resource ID from your DB
CONCURRENT_REQUESTS = 10


async def get_auth_headers(client: httpx.AsyncClient) -> tuple[dict, int]:
    # Login using OAuth2 form data
    login_resp = await client.post(
        f"{BASE_URL}/users/login",
        data={"username": EMAIL, "password": PASSWORD},
    )
    login_resp.raise_for_status()
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch current user ID
    me_resp = await client.get(f"{BASE_URL}/users/me", headers=headers)
    me_resp.raise_for_status()
    user_id = me_resp.json()["id"]
    return headers, user_id


async def attempt_booking(client: httpx.AsyncClient, headers: dict, payload: dict, worker_id: int):
    resp = await client.post(f"{BASE_URL}/bookings/", json=payload, headers=headers)
    return worker_id, resp.status_code, resp.json()


async def attempt_cancel(client: httpx.AsyncClient, headers: dict, booking_id: int, version: int, worker_id: int):
    payload = {"new_status": "cancelled", "expected_version": version}
    resp = await client.patch(f"{BASE_URL}/bookings/{booking_id}/status", json=payload, headers=headers)
    return worker_id, resp.status_code, resp.json()


async def main():
    async with httpx.AsyncClient(timeout=15.0) as client:
        headers, user_id = await get_auth_headers(client)

        # Pick a clean future time slot (tomorrow, 10:00 AM - 11:00 AM UTC)
        start = (datetime.now(timezone.utc) + timedelta(days=1)).replace(
            hour=8, minute=0, second=0, microsecond=0
        )
        end = start + timedelta(hours=1)

        booking_payload = {
            "start_time": start.isoformat(),
            "end_time": end.isoformat(),
            "status": "confirmed",
            "resource_id": RESOURCE_ID,
            "user_id": user_id,
        }

        print(f"\n--- TEST 1: Firing {CONCURRENT_REQUESTS} Simultaneous Booking Creations ---")
        create_tasks = [
            attempt_booking(client, headers, booking_payload, i + 1)
            for i in range(CONCURRENT_REQUESTS)
        ]
        create_results = await asyncio.gather(*create_tasks)

        created_booking = None
        success_count = 0
        conflict_count = 0

        for worker_id, status_code, body in create_results:
            msg = body.get("detail") or f"Booking ID: {body.get('id')}"
            print(f"Worker {worker_id:02d} -> HTTP {status_code} | {msg}")
            if status_code in (200, 201):
                success_count += 1
                created_booking = body
            elif status_code == 409:
                conflict_count += 1

        print(f"\nTest 1 Summary: {success_count} succeeded, {conflict_count} blocked (409 Conflict).")

        if not created_booking:
            print("No booking was created (slot may already be taken). Change the time slot and re-run.")
            return

        booking_id = created_booking["id"]
        version = created_booking["version"]

        print(f"\n--- TEST 2: Firing {CONCURRENT_REQUESTS} Simultaneous Cancellations (version={version}) ---")
        cancel_tasks = [
            attempt_cancel(client, headers, booking_id, version, i + 1)
            for i in range(CONCURRENT_REQUESTS)
        ]
        cancel_results = await asyncio.gather(*cancel_tasks)

        cancel_success = 0
        cancel_conflict = 0

        for worker_id, status_code, body in cancel_results:
            msg = body.get("detail") or f"Updated to v{body.get('version')}"
            print(f"Worker {worker_id:02d} -> HTTP {status_code} | {msg}")
            if status_code == 200:
                cancel_success += 1
            elif status_code == 409:
                cancel_conflict += 1

        print(f"\nTest 2 Summary: {cancel_success} succeeded, {cancel_conflict} blocked (409 Conflict).")


if __name__ == "__main__":
    asyncio.run(main())