from pydantic import BaseModel, EmailStr, ConfigDict
from datetime import datetime
from typing import Optional
from datetime import datetime, timezone
from pydantic import BaseModel, ConfigDict, model_validator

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

    @model_validator(mode="after")
    def validate_booking_times(self):
        # Handle both timezone-aware (from React toISOString) and naive datetimes (from Swagger)
        now = datetime.now(timezone.utc) if self.start_time.tzinfo else datetime.now()

        if self.start_time < now:
            raise ValueError("Start time cannot be in the past.")

        if self.end_time <= self.start_time:
            raise ValueError("End time must be after the start time.")

        return self

class BookingResponse(BookingBase):
    id: int
    start_time: datetime
    end_time: datetime
    status: str
    resource_id: int
    user_id: int
    version: int
    
    resource: Optional["ResourceResponse"] = None
    user: Optional["UserResponse"] = None
   
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str