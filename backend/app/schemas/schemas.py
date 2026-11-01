from pydantic import BaseModel, EmailStr, ConfigDict
from datetime import datetime
from typing import Optional

class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: str = "student"

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int

    model_config = ConfigDict(from_attributes=True)

class ResourceBase(BaseModel):
    name: str
    type: str
    capacity: int
    is_active: bool = True

class ResourceCreate(ResourceBase):
    pass

class ResourceResponse(ResourceBase):
    id: int

    model_config = ConfigDict(from_attributes=True)

class BookingBase(BaseModel):
    start_time: datetime
    end_time: datetime
    status: str = "confirmed"

class BookingCreate(BookingBase):
    resource_id: int
    user_id: int

class BookingResponse(BookingBase):
    id: int
    resource_id: int
    user_id: int
    version: int

    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str