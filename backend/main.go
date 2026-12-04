package main

import (
	"flash-pdv/src/config"
	"flash-pdv/src/handler"
	"flash-pdv/src/repository"
	"flash-pdv/src/service"
	"log"

	"fmt"
	"net/http"
	"os"

	auth "flash-pdv/src/middleware"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/joho/godotenv"
)

func main() {
	err := godotenv.Load()

	if err != nil {
		log.Fatal("error loading .env file")
	}

	db, err := config.ConnectDB()

	if err != nil {
		log.Fatalf("cannot connect to database: %v", err)
	}

	r := chi.NewRouter()

	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)

	r.Use(cors.Handler(cors.Options{
		AllowedOrigins: []string{
			"*",
		},

		AllowedMethods: []string{
			"GET",
			"POST",
			"PUT",
			"PATCH",
			"DELETE",
			"OPTIONS",
		},

		AllowedHeaders: []string{
			"Accept",
			"Authorization",
			"Content-Type",
			"X-CSRF-Token",
		},
	}))

	operatorRepository := repository.NewOperatorRepository(db)
	operatorService := service.NewOperatorService(operatorRepository)
	operatorHandler := handler.NewOperatorHandler(operatorService)

	authService := service.NewAuthService(operatorRepository)
	authHandler := handler.NewAuthHandler(authService)

	orderRepository := repository.NewOrderRepository(db)
	tableRepository := repository.NewTableRepository(db)
	commandRepository := repository.NewCommandRepository(db)
	categoryRepository := repository.NewCategoryRepository(db)
	productRepository := repository.NewProductRepository(db)
	optionCategoryRepository := repository.NewOptionCategoryRepository(db)
	optionRepository := repository.NewOptionRepository(db)

	orderService := service.NewOrderService(orderRepository, productRepository, tableRepository, commandRepository)
	orderHandler := handler.NewOrderHandler(orderService)

	tableService := service.NewTableService(tableRepository, orderRepository)
	tableHandler := handler.NewTableHandler(tableService)

	commandService := service.NewCommandService(commandRepository, orderRepository)
	commandHandler := handler.NewCommandHandler(commandService)

	categoryService := service.NewCategoryService(categoryRepository)
	categoryHandler := handler.NewCategoryHandler(categoryService)

	productService := service.NewProductService(productRepository, categoryRepository, optionRepository)
	productHandler := handler.NewProductHandler(productService)

	optionCategoryService := service.NewOptionCategoryService(optionCategoryRepository)
	optionCategoryHandler := handler.NewOptionCategoryHandler(optionCategoryService)

	optionService := service.NewOptionService(optionRepository, optionCategoryRepository)
	optionHandler := handler.NewOptionHandler(optionService)

	r.Route("/api", func(r chi.Router) {
		r.Post("/auth/login", authHandler.Login)

		r.Group(func(r chi.Router) {
			r.Use(auth.AuthMiddleware)

			r.With(auth.CheckRole("ADMIN")).Route("/", func(r chi.Router) {
				r.Post("/table", tableHandler.Create)
				r.Post("/table/batch", tableHandler.CreateBatch)
				r.Delete("/table/{id}", tableHandler.Delete)

				r.Post("/command", commandHandler.Create)
				r.Post("/command/batch", commandHandler.CreateBatch)
				r.Delete("/command/{id}", commandHandler.Delete)

				r.Post("/category", categoryHandler.Create)
				r.Delete("/category/{id}", categoryHandler.Delete)

				r.Post("/option-category", optionCategoryHandler.Create)
				r.Delete("/option-category/{id}", optionCategoryHandler.Delete)

				r.Get("/operator", operatorHandler.FindAll)
				r.Post("/operator", operatorHandler.Create)
				r.Delete("/operator/{id}", operatorHandler.Delete)
			})

			r.Get("/table", tableHandler.FindAll)
			r.Get("/table/{number}", tableHandler.GetTableByNumber)

			r.Get("/command", commandHandler.FindAll)
			r.Get("/command/{number}", commandHandler.GetCommandByNumber)

			r.Get("/categories", categoryHandler.FindAll)
			r.Get("/option-categories", optionCategoryHandler.FindAll)

			r.Post("/order", orderHandler.Create)
			r.Get("/order/list", orderHandler.List)
			r.Get("/order/{id}", orderHandler.GetById)
			r.Patch("/order/{id}/delivery-info", orderHandler.UpdateDeliveryInfo)
			r.Patch("/order/{id}/approve", orderHandler.Approve)
			r.Patch("/order/{id}/canceled", orderHandler.Canceled)
			r.Patch("/order/{id}/completed", orderHandler.Completed)
			r.Patch("/order/{id}/delivery", orderHandler.OutForDelivery)
			r.Patch("/order/{id}/ready", orderHandler.Ready)
			r.Patch("/order/{id}/working", orderHandler.Working)
			r.Post("/order/{id}/add/products", orderHandler.AddProducts)
			r.Delete("/order/{id}/products/{itemId}", orderHandler.RemoveProduct)
			r.Patch("/order/{id}/close", orderHandler.Close)

			r.Post("/product", productHandler.Create)
			r.Put("/product/{id}", productHandler.Update)
			r.Delete("/product/{id}", productHandler.Delete)
			r.Get("/product/list", productHandler.List)

			r.Post("/option", optionHandler.Create)
			r.Put("/option/{id}", optionHandler.Update)
			r.Delete("/option/{id}", optionHandler.Delete)
			r.Get("/option/list", optionHandler.List)
		})
	})

	port := os.Getenv("PORT")
	fmt.Printf("🚀 server is running, port: %s\n", port)
	http.ListenAndServe(fmt.Sprintf(":%s", port), r)
}
