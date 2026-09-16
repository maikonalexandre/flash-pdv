package config

import (
	"flash-pdv/src/model"
	"flash-pdv/src/utils"
	"fmt"
	"os"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func ConnectDB() (*gorm.DB, error) {
	user := os.Getenv("DB_USER")
	pass := os.Getenv("DB_PASS")
	host := os.Getenv("DB_HOST")
	port := os.Getenv("DB_PORT")
	name := os.Getenv("DB_NAME")

	// Maria db --------------------------------------------------------------------------------
	// dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
	// 	user, pass, host, port, name,
	// )

	// db, err := gorm.Open(mysql.Open(dsn), &gorm.Config{})
	// if err != nil {
	// 	return nil, err
	// }
	//
	// --------------------------------------------------------------------------------------------

	dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=disable TimeZone=America/Sao_Paulo",
		host, user, pass, name, port,
	)

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		TranslateError: true,
	})

	if err != nil {
		return nil, fmt.Errorf("could't connect to database: %w", err)
	}

	err = db.AutoMigrate(
		&model.Operator{},
		&model.Table{},
		&model.Command{},
		&model.Order{},
		&model.Category{},
		&model.Product{},
		&model.ModifiersGroup{},
		&model.Option{},
		&model.OrderItem{},
		&model.OrderItemOption{},
		&model.Payment{},
	)
	if err != nil {
		return nil, err
	}

	if err := Seed(db); err != nil {
		return nil, fmt.Errorf("could't connect to database: %w", err)
	}

	return db, nil
}

func Seed(db *gorm.DB) error {
	var count int64
	db.Model(&model.Operator{}).Where("role = ?", "ADMIN").Count(&count)

	if count == 0 {
		hashedPin, err := utils.HashPin("0000")

		if err != nil {
			return fmt.Errorf("error while generating a hashed pin %v", err)
		}

		admin := model.Operator{
			Name:  "Admim",
			Login: "admin",
			Pin:   hashedPin,
			Role:  "ADMIN",
		}

		if err := db.Create(&admin).Error; err != nil {
			return fmt.Errorf("couldn't create an admin %v", err)
		}

		fmt.Println("✅ admin user created")
	}

	return nil
}

// Sqlite --------------------------------------------------------------------------------
// package config

// import (
// 	"flash-pdv/src/model"
// 	"os"
// 	"path/filepath"

// 	"github.com/glebarez/sqlite"
// 	"gorm.io/gorm"
// )

// func ConnectDB() (*gorm.DB, error) {
// 	configDir, err := os.UserConfigDir()
// 	if err != nil {
// 		return nil, err
// 	}

// 	appDir := filepath.Join(configDir, "flash-pdv")
// 	dbFolder := filepath.Join(appDir, "db")
// 	dbPath := filepath.Join(dbFolder, "pdv.db")

// 	if _, err := os.Stat(dbFolder); os.IsNotExist(err) {
// 		err := os.MkdirAll(dbFolder, os.ModePerm)
// 		if err != nil {
// 			return nil, err
// 		}
// 	}

// 	db, err := gorm.Open(sqlite.Open(dbPath), &gorm.Config{})
// 	if err != nil {
// 		return nil, err
// 	}

// 	err = db.AutoMigrate(&model.Table{})
// 	if err != nil {
// 		return nil, err
// 	}

// 	return db, nil
// }
