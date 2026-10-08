package model

import "errors"

type Table struct {
	Base
	Number uint `gorm:"not null;unique"`
}

var (
	ErrTableAlreadyExists  = errors.New("table already exists")
	ErrTableNotFound       = errors.New("table not found")
	ErrTableHasActiveOrder = errors.New("table has an active order")
)
