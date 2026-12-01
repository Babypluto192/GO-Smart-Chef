package main

import (
	"context"
	"database/sql"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/joho/godotenv"

	_ "modernc.org/sqlite"
)

func main() {

	// ======================================
	// LOAD ENVIRONMENT VARIABLES
	// ======================================

	if err := godotenv.Load(); err != nil {
		log.Println("Файл .env не найден, используются системные переменные")
	}

	// Gemini API key
	apiKey := os.Getenv("GEMINI_API_KEY")

	if apiKey == "" {
		log.Fatal("Ошибка: GEMINI_API_KEY не задан")
	}

	// JWT secret
	jwtSecret := os.Getenv("JWT_SECRET")

	if jwtSecret == "" {
		log.Fatal("Ошибка: JWT_SECRET не задан")
	}

	db, err := sql.Open(
		"sqlite",
		"./recipes.db?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)",
	)
	if err != nil {
		log.Fatal("Ошибка открытия SQLite: ", err)
	}
	defer db.Close()

	db.SetMaxOpenConns(1)
	db.SetMaxIdleConns(1)
	db.SetConnMaxLifetime(30 * time.Minute)

	// Check database connection
	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)

	defer cancel()

	if err := db.PingContext(ctx); err != nil {
		log.Fatal("Ошибка подключения к Supabase: ", err)
	}

	log.Println("Успешное подключение к Supabase PostgreSQL")

	// ======================================
	// INITIALIZE REPOSITORY
	// ======================================

	repo := NewRepository(db)

	if err := repo.InitSchema(); err != nil {
		log.Fatal("Ошибка создания таблиц: ", err)
	}

	log.Println("Таблицы базы данных готовы")

	// ======================================
	// INITIALIZE SERVICES
	// ======================================

	service := NewService(
		repo,
		apiKey,
		jwtSecret,
	)

	controller := NewMainController(service)

	// ======================================
	// HTTP ROUTES
	// ======================================

	mux := http.NewServeMux()

	// --------------------------------------
	// AUTHENTICATION
	// --------------------------------------

	mux.HandleFunc(
		"POST /api/register",
		controller.Register,
	)

	mux.HandleFunc(
		"POST /api/login",
		controller.Login,
	)
	mux.HandleFunc(
		"GET /api/profile",
		controller.AuthMiddleware(controller.GetProfile),
	)

	mux.HandleFunc(
		"PUT /api/profile/preferences",
		controller.AuthMiddleware(controller.UpdatePreferences),
	)
	// --------------------------------------
	// RECIPE GENERATION
	// --------------------------------------

	mux.HandleFunc(
		"POST /api/recipes/generate",
		controller.AuthMiddleware(
			controller.GenerateRecipe,
		),
	)

	// Recipe of the day
	mux.HandleFunc(
		"GET /api/recipes/daily",
		controller.GetRecipeOfTheDay,
	)

	// --------------------------------------
	// PERSONALIZED RECOMMENDATIONS
	// --------------------------------------

	mux.HandleFunc(
		"GET /api/recipes/recommendations",
		controller.AuthMiddleware(
			controller.GetPersonalizedRecipes,
		),
	)

	// --------------------------------------
	// RECIPE HISTORY
	// --------------------------------------

	mux.HandleFunc(
		"GET /api/recipes/history",
		controller.AuthMiddleware(
			controller.GetRecipeHistory,
		),
	)

	// --------------------------------------
	// FAVORITE RECIPES
	// --------------------------------------

	// Get all favorite recipes
	mux.HandleFunc(
		"GET /api/favorites",
		controller.AuthMiddleware(
			controller.GetFavoriteRecipes,
		),
	)

	// Add recipe to favorites
	mux.HandleFunc(
		"POST /api/favorites",
		controller.AuthMiddleware(
			controller.AddFavoriteRecipe,
		),
	)

	// Remove recipe from favorites
	mux.HandleFunc(
		"DELETE /api/favorites/{recipeID}",
		controller.AuthMiddleware(
			controller.RemoveFavoriteRecipe,
		),
	)

	// --------------------------------------
	// RECIPE IMAGES
	// --------------------------------------

	mux.HandleFunc(
		"POST /api/recipes/image",
		controller.AuthMiddleware(
			controller.GenerateOrSearchImage,
		),
	)

	// --------------------------------------
	// SWAGGER DOCUMENTATION
	// --------------------------------------

	mux.HandleFunc(
		"GET /swagger",
		controller.SwaggerUI,
	)

	mux.HandleFunc(
		"GET /swagger.json",
		controller.SwaggerSpec,
	)

	// ======================================
	// CORS
	// ======================================

	handlerWithCORS := controller.CORSMiddleware(mux)

	// ======================================
	// START SERVER
	// ======================================

	port := os.Getenv("PORT")

	if port == "" {
		port = "8080"
	}

	log.Printf(
		"SmartChef server running at http://localhost:%s",
		port,
	)

	log.Printf(
		"Swagger UI: http://localhost:%s/swagger",
		port,
	)

	if err := http.ListenAndServe(
		":"+port,
		handlerWithCORS,
	); err != nil {

		log.Fatal("Ошибка запуска сервера: ", err)
	}
}
