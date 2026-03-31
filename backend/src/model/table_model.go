package model

type Table struct {
	Base
	Number uint `gorm:"not null;unique"`
}
