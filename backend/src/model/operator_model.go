package model

import "errors"

type Operator struct {
	Base
	Name   string `gorm:"type:text;size(100)"`
	Login  string `gorm:"size:20;uniqueIndex;not null"`
	Pin    string `gorm:"not null"`
	Active bool   `gorm:"default:true"`
	Role   string `gorm:"type:text;default:'PADRAO';check:role IN ('PADRAO','ADMIN')"`
}

var (
	ErrOperatorNotFound      = errors.New("operator not found")
	ErrOperatorAlreadyExists = errors.New("operator already exists")
)
