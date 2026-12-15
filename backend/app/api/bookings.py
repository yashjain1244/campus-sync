from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.orm import Session

from app.schemas import schemas
from app.core.database import get_db
from app import crud
from app.api.dependencies import get_current_user
from app.models.models import User
from app.models.models import Resource, Booking

router = APIRouter()

@router.post("/", response_model=schemas.BookingResponse, status_code=status.HTTP_201_CREATED)
def create_booking(
    booking: schemas.BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Lock the parent Resource row until this transaction commits or rolls back
    resource = (
        db.query(Resource)
        .filter(Resource.id == booking.resource_id)
        .with_for_update()
        .first()
    )

    if not resource or not resource.is_active:
        raise HTTPException(status_code=404, detail="Resource not found or inactive.")

    # 2. Check for overlapping confirmed bookings safely under the lock
    overlapping = db.query(Booking).filter(
        Booking.resource_id == booking.resource_id,
        Booking.status == "confirmed",
        Booking.start_time < booking.end_time,
        Booking.end_time > booking.start_time,
    ).first()

    if overlapping:
        raise HTTPException(
            status_code=409,
            detail="This resource is already booked for the requested time slot."
        )

    # 3. Create and commit the booking (releases the lock automatically)
    db_booking = Booking(**booking.model_dump())
    db.add(db_booking)
    db.commit()
    db.refresh(db_booking)
    return db_booking

@router.patch("/{booking_id}/status", response_model=schemas.BookingResponse)
def update_booking_status(
    booking_id: int,
    new_status: str = Body(..., embed=True),
    expected_version: int = Body(..., embed=True),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        booking = crud.update_booking_status(
            db=db, 
            booking_id=booking_id, 
            new_status=new_status, 
            expected_version=expected_version
        )
        if not booking:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
        return booking
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(e))
    
@router.get("/me", response_model=List[schemas.BookingResponse])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Booking).filter(Booking.user_id == current_user.id).order_by(Booking.start_time.desc()).all()

@router.get("/all", response_model=List[schemas.BookingResponse])
def get_all_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.email != "admin@campus.edu":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can view all bookings."
        )

    return db.query(Booking).order_by(Booking.start_time.desc()).all()