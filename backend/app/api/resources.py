from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app.schemas import schemas
from app.core.database import get_db
from app import crud
from app.api.dependencies import get_current_user
from app.models.models import User

router = APIRouter()

@router.post("/", response_model=schemas.ResourceResponse)
def create_resource(
    resource: schemas.ResourceCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user) 
):
    return crud.create_resource(db=db, resource=resource)

@router.get("/", response_model=List[schemas.ResourceResponse])
def read_resources(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_resources(db, skip=skip, limit=limit)