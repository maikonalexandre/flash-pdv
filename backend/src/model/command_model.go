package model

import "errors"

type Command struct {
	Base
	Number uint `gorm:"not null;unique"`
}

var (
	ErrCommandAlreadyExists = errors.New("command already exists")
	ErrCommandNotFound      = errors.New("command not found")
)
