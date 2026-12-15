from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.models.models import Resource
from app.models.models import Booking

from app.schemas import schemas
from app.core.database import get_db
from app import crud
from app.api.dependencies import get_current_user
from app.models.models import User

router = APIRouter()

@router.post("/", response_model=schemas.ResourceResponse, status_code=status.HTTP_201_CREATED)
def create_resource(
    resource: schemas.ResourceCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.email != "admin@campus.edu":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Only administrators can create new resources."
        )
        
    return crud.create_resource(db=db, resource=resource)

@router.get("/", response_model=List[schemas.ResourceResponse])
def read_resources(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_resources(db, skip=skip, limit=limit)
@router.patch("/{resource_id}/toggle", response_model=schemas.ResourceResponse)
def toggle_resource_status(
    resource_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.email != "admin@campus.edu":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Only administrators can modify resources."
        )
        
    resource = db.query(Resource).filter(Resource.id == resource_id).first()
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")

    resource.is_active = not resource.is_active
    db.commit()
    db.refresh(resource)
    
    return resource
@router.get("/{resource_id}/bookings", response_model=List[schemas.BookingResponse])
def get_resource_bookings(
    resource_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    bookings = db.query(Booking).filter(
        Booking.resource_id == resource_id,
        Booking.status == 'confirmed'
    ).order_by(Booking.start_time).all()
    
    return bookings