package e2e_test

import (
	"bytes"
	"context"
	"encoding/json"
	"flash-pdv/src/model"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/testcontainers/testcontainers-go"
	"github.com/testcontainers/testcontainers-go/modules/postgres"
	"github.com/testcontainers/testcontainers-go/wait"
	gormpostgres "gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func setupTestDB(t *testing.T) (*gorm.DB, func()) {
	ctx := context.Background()

	pgContainer, err := postgres.Run(ctx, "postgres:16-alpine",
		postgres.WithDatabase("testdb"),
		postgres.WithUsername("testuser"),
		postgres.WithPassword("testpass"),
		testcontainers.WithWaitStrategy(
			wait.ForLog("database system is ready to accept connections").
				WithOccurrence(2).
				WithStartupTimeout(5*time.Second),
		),
	)

	if err != nil {
		t.Fatalf("error while starting postgres connection: %v", err)
	}

	connectionString, err := pgContainer.ConnectionString(ctx, "sslmode=disable")
	if err != nil {
		t.Fatalf("error while getting database url: %v", err)
	}

	db, err := gorm.Open(gormpostgres.Open(connectionString), &gorm.Config{
		TranslateError: true,
		// Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		t.Fatalf("GORM couldn't connect to database: %v", err)
	}

	err = db.AutoMigrate(
		&model.Operator{},
		&model.Table{},
		&model.Command{},
		&model.Order{},
		&model.Category{},
		&model.Product{},
		&model.OptionCategory{},
		&model.Option{},
		&model.ModifiersGroup{},
		&model.ModifiersGroupOption{},
		&model.OrderItem{},
		&model.OrderItemOption{},
		&model.Payment{},
	)

	if err != nil {
		t.Fatalf("error while running migrations: %v", err)
	}

	cleanup := func() {
		if err := pgContainer.Terminate(ctx); err != nil {
			t.Fatalf("error while cleaning container: %v", err)
		}
	}

	return db, cleanup
}

func executeRequest(handler http.Handler, method, path string, body any) *httptest.ResponseRecorder {
	var buf bytes.Buffer
	if body != nil {
		json.NewEncoder(&buf).Encode(body)
	}

	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")

	rr := httptest.NewRecorder()
	handler.ServeHTTP(rr, req)
	return rr
}

func seedOperator(t *testing.T, db *gorm.DB, login string) *model.Operator {
	t.Helper()

	operator := &model.Operator{
		Name:  login,
		Login: login,
		Pin:   "0000",
		Role:  "PADRAO",
	}

	if err := db.Create(operator).Error; err != nil {
		t.Fatalf("❌ error: %v", err)
	}

	return operator
}

func seedOptionCategory(t *testing.T, db *gorm.DB, name string) *model.OptionCategory {
	t.Helper()

	category := &model.OptionCategory{Name: name}
	if err := db.Create(category).Error; err != nil {
		t.Fatalf("❌ error: %v", err)
	}

	return category
}

func seedOption(t *testing.T, db *gorm.DB, categoryID uuid.UUID, name string, price uint) model.Option {
	t.Helper()

	option := model.Option{Name: name, Price: price, OptionCategoryID: categoryID}
	if err := db.Create(&option).Error; err != nil {
		t.Fatalf("❌ error: %v", err)
	}

	return option
}

// seedGroup monta um grupo (ainda sem produto) ligado às opções já cadastradas, na ordem dada.
func seedGroup(name, groupType string, min, max uint, options ...model.Option) model.ModifiersGroup {
	links := make([]model.ModifiersGroupOption, len(options))
	for i := range options {
		links[i] = model.ModifiersGroupOption{
			OptionID: options[i].ID,
			Position: uint(i),
			Option:   &options[i],
		}
	}

	return model.ModifiersGroup{
		Name:          name,
		Type:          groupType,
		MinSelections: min,
		MaxSelections: max,
		Options:       links,
	}
}
