from sqlalchemy.orm import Session
from sqlalchemy.orm.exc import StaleDataError
from app.models import models
from app.schemas import schemas
from app.core.security import get_password_hash

def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def create_user(db: Session, user: schemas.UserCreate):
    hashed_password = get_password_hash(user.password)
    
    db_user = models.User(
        name=user.name,
        email=user.email,
        role=user.role,
        password_hash=hashed_password
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def get_resources(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Resource).offset(skip).limit(limit).all()

def create_resource(db: Session, resource: schemas.ResourceCreate):
    db_resource = models.Resource(**resource.model_dump())
    db.add(db_resource)
    db.commit()
    db.refresh(db_resource)
    return db_resource

def create_booking(db: Session, booking: schemas.BookingCreate):
    overlapping = db.query(models.Booking).filter(
        models.Booking.resource_id == booking.resource_id,
        models.Booking.status == "confirmed",
        models.Booking.start_time < booking.end_time,
        models.Booking.end_time > booking.start_time
    ).first()
    
    if overlapping:
        raise ValueError("This resource is already booked for the requested time slot.")
        
    db_booking = models.Booking(**booking.model_dump())
    db.add(db_booking)
    db.commit()
    db.refresh(db_booking)
    return db_booking

def update_booking_status(db: Session, booking_id: int, new_status: str, expected_version: int):
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        return None
        
    if booking.version != expected_version:
        raise ValueError("Concurrency conflict: This booking was modified by another user since you loaded it.")
        
    booking.status = new_status
    
    try:
        db.commit()
        db.refresh(booking)
        return booking
    except StaleDataError:
        db.rollback()
        raise ValueError("Concurrency conflict: Database transaction rejected to prevent overwrite.")