// main_controller.go
package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"
)

type contextKey string

const userIDKey contextKey = "user_id"

type MainController struct {
	service *Service
}

func NewMainController(service *Service) *MainController {
	return &MainController{service: service}
}

// ======================================
// JSON RESPONSE
// ======================================

func writeJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(data)
}

func writeServiceError(
	w http.ResponseWriter,
	err error,
	message string,
) {
	status := http.StatusInternalServerError

	if errors.Is(err, sql.ErrNoRows) {
		status = http.StatusNotFound
	}

	writeJSON(w, status, map[string]string{
		"error": message,
	})
}

// ======================================
// CORS
// ======================================

func (c *MainController) CORSMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set(
			"Access-Control-Allow-Methods",
			"GET, POST, PUT, DELETE, OPTIONS",
		)
		w.Header().Set(
			"Access-Control-Allow-Headers",
			"Content-Type, Authorization",
		)

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(w, r)
	})
}

// ======================================
// AUTHENTICATION MIDDLEWARE
// ======================================

func (c *MainController) AuthMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")

		if !strings.HasPrefix(authHeader, "Bearer ") {
			writeJSON(w, http.StatusUnauthorized, map[string]string{
				"error": "требуется заголовок Authorization: Bearer <token>",
			})
			return
		}

		token := strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))

		if token == "" {
			writeJSON(w, http.StatusUnauthorized, map[string]string{
				"error": "токен не указан",
			})
			return
		}

		userID, err := c.service.ParseToken(token)
		if err != nil {
			writeJSON(w, http.StatusUnauthorized, map[string]string{
				"error": "невалидный или просроченный токен",
			})
			return
		}

		ctx := context.WithValue(r.Context(), userIDKey, userID)
		next(w, r.WithContext(ctx))
	}
}

func getAuthenticatedUserID(
	w http.ResponseWriter,
	r *http.Request,
) (int, bool) {
	userID, ok := r.Context().Value(userIDKey).(int)

	if !ok || userID <= 0 {
		writeJSON(w, http.StatusUnauthorized, map[string]string{
			"error": "пользователь не авторизован",
		})
		return 0, false
	}

	return userID, true
}

// ======================================
// REGISTER
// ======================================

func (c *MainController) Register(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Username    string `json:"username"`
		Password    string `json:"password"`
		Preferences string `json:"preferences"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{
			"error": "некорректный JSON",
		})
		return
	}

	if err := c.service.Register(
		req.Username,
		req.Password,
		req.Preferences,
	); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{
			"error": err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusCreated, map[string]string{
		"message": "пользователь успешно зарегистрирован",
	})
}

// ======================================
// LOGIN
// ======================================

func (c *MainController) Login(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{
			"error": "некорректный JSON",
		})
		return
	}

	token, err := c.service.Login(req.Username, req.Password)
	if err != nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{
			"error": err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{
		"token": token,
	})
}

// ======================================
// GENERATE RECIPE
// ======================================

func (c *MainController) GenerateRecipe(
	w http.ResponseWriter,
	r *http.Request,
) {
	userID, ok := getAuthenticatedUserID(w, r)
	if !ok {
		return
	}

	var req struct {
		Mode        string   `json:"mode"`
		Ingredients []string `json:"ingredients"`
		DishName    string   `json:"dish_name"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{
			"error": "некорректный JSON",
		})
		return
	}

	recipe, err := c.service.GenerateRecipeContext(
		r.Context(),
		userID,
		req.Mode,
		req.Ingredients,
		req.DishName,
	)

	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{
			"error": err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{
		"recipe": recipe,
	})
}

// ======================================
// RECIPE OF THE DAY
// ======================================

func (c *MainController) GetRecipeOfTheDay(
	w http.ResponseWriter,
	r *http.Request,
) {
	recipe, err := c.service.GetRecipeOfTheDay()

	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{
			"error": "не удалось получить рецепт дня",
		})
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{
		"recipe_of_the_day": recipe,
	})
}

// ======================================
// PERSONALIZED RECOMMENDATIONS
// GET /api/recipes/recommendations
// ======================================

func (c *MainController) GetPersonalizedRecipes(
	w http.ResponseWriter,
	r *http.Request,
) {
	userID, ok := getAuthenticatedUserID(w, r)
	if !ok {
		return
	}

	// refresh=true requests a new recommendation set.
	forceRefresh := strings.EqualFold(
		r.URL.Query().Get("refresh"),
		"true",
	)

	recipes, err := c.service.GetPersonalizedRecipes(
		userID,
		forceRefresh,
	)

	if err != nil {
		writeServiceError(
			w,
			err,
			"не удалось загрузить персональные рекомендации",
		)
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"recipes": recipes,
		"count":   len(recipes),
	})
}

// ======================================
// RECIPE HISTORY
// GET /api/recipes/history
// ======================================

func (c *MainController) GetRecipeHistory(
	w http.ResponseWriter,
	r *http.Request,
) {
	userID, ok := getAuthenticatedUserID(w, r)
	if !ok {
		return
	}

	recipes, err := c.service.GetRecipeHistory(userID)

	if err != nil {
		writeServiceError(
			w,
			err,
			"не удалось загрузить историю рецептов",
		)
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"recipes": recipes,
		"count":   len(recipes),
	})
}

// ======================================
// FAVORITE RECIPES
// GET /api/favorites
// ======================================

func (c *MainController) GetFavoriteRecipes(
	w http.ResponseWriter,
	r *http.Request,
) {
	userID, ok := getAuthenticatedUserID(w, r)
	if !ok {
		return
	}

	recipes, err := c.service.GetFavoriteRecipes(userID)

	if err != nil {
		writeServiceError(
			w,
			err,
			"не удалось загрузить избранные рецепты",
		)
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"recipes": recipes,
		"count":   len(recipes),
	})
}

// ======================================
// ADD FAVORITE
// POST /api/favorites
// Body: { "recipe_id": 123 }
// ======================================

func (c *MainController) AddFavoriteRecipe(
	w http.ResponseWriter,
	r *http.Request,
) {
	userID, ok := getAuthenticatedUserID(w, r)
	if !ok {
		return
	}

	var req struct {
		RecipeID int64 `json:"recipe_id"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{
			"error": "некорректный JSON",
		})
		return
	}

	if req.RecipeID <= 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{
			"error": "укажите корректный recipe_id",
		})
		return
	}

	if err := c.service.AddFavoriteRecipe(
		userID,
		req.RecipeID,
	); err != nil {
		writeServiceError(
			w,
			err,
			"не удалось добавить рецепт в избранное",
		)
		return
	}

	writeJSON(w, http.StatusCreated, map[string]interface{}{
		"message":   "рецепт добавлен в избранное",
		"recipe_id": req.RecipeID,
	})
}

// ======================================
// REMOVE FAVORITE
// DELETE /api/favorites/{recipeID}
// ======================================

func (c *MainController) RemoveFavoriteRecipe(
	w http.ResponseWriter,
	r *http.Request,
) {
	userID, ok := getAuthenticatedUserID(w, r)
	if !ok {
		return
	}

	recipeID, err := strconv.ParseInt(
		r.PathValue("recipeID"),
		10,
		64,
	)

	if err != nil || recipeID <= 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{
			"error": "некорректный recipeID",
		})
		return
	}

	if err := c.service.RemoveFavoriteRecipe(
		userID,
		recipeID,
	); err != nil {
		writeServiceError(
			w,
			err,
			"не удалось удалить рецепт из избранного",
		)
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"message":   "рецепт удалён из избранного",
		"recipe_id": recipeID,
	})
}

// ======================================
// GENERATE OR SEARCH IMAGE
// ======================================

func (c *MainController) GenerateOrSearchImage(
	w http.ResponseWriter,
	r *http.Request,
) {
	var req struct {
		DishName string `json:"dish_name"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{
			"error": "некорректный JSON",
		})
		return
	}

	image, err := c.service.GenerateOrSearchImage(req.DishName)

	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{
			"error": err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, image)
}

// ======================================
// SWAGGER UI
// ======================================

func (c *MainController) SwaggerUI(
	w http.ResponseWriter,
	r *http.Request,
) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")

	html := `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <title>SmartChef API — Swagger UI</title>
  <link rel="stylesheet"
        href="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: '/swagger.json',
        dom_id: '#swagger-ui'
      });
    };
  </script>
</body>
</html>`

	_, _ = w.Write([]byte(html))
}

// ======================================
// SWAGGER SPECIFICATION
// ======================================

func (c *MainController) SwaggerSpec(
	w http.ResponseWriter,
	r *http.Request,
) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")

	spec := `{
  "openapi": "3.0.0",
  "info": {
    "title": "SmartChef API",
    "version": "2.0.0",
    "description": "Go backend for SmartChef with PostgreSQL, Gemini recommendations, recipe history and favorites."
  },
  "components": {
    "securitySchemes": {
      "bearerAuth": {
        "type": "http",
        "scheme": "bearer",
        "bearerFormat": "JWT"
      }
    }
  },
  "paths": {
    "/api/register": {
      "post": {
        "tags": ["Authentication"],
        "summary": "Register a user",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": ["username", "password"],
                "properties": {
                  "username": {"type": "string"},
                  "password": {"type": "string"},
                  "preferences": {"type": "string"}
                }
              }
            }
          }
        },
        "responses": {
          "201": {"description": "User registered"},
          "400": {"description": "Invalid request"}
        }
      }
    },
    "/api/login": {
      "post": {
        "tags": ["Authentication"],
        "summary": "Log in and receive a JWT",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": ["username", "password"],
                "properties": {
                  "username": {"type": "string"},
                  "password": {"type": "string"}
                }
              }
            }
          }
        },
        "responses": {
          "200": {"description": "JWT token returned"},
          "401": {"description": "Invalid credentials"}
        }
      }
    },
    "/api/recipes/generate": {
      "post": {
        "tags": ["Recipes"],
        "summary": "Generate a recipe by ingredients or dish name",
        "security": [{"bearerAuth": []}],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "mode": {
                    "type": "string",
                    "enum": ["ingredients", "dish_name"]
                  },
                  "ingredients": {
                    "type": "array",
                    "items": {"type": "string"}
                  },
                  "dish_name": {"type": "string"}
                }
              }
            }
          }
        },
        "responses": {
          "200": {"description": "Generated recipe"},
          "401": {"description": "Unauthorized"}
        }
      }
    },
    "/api/recipes/daily": {
      "get": {
        "tags": ["Recipes"],
        "summary": "Get the recipe of the day",
        "responses": {
          "200": {"description": "Recipe of the day"}
        }
      }
    },
    "/api/recipes/recommendations": {
      "get": {
        "tags": ["Recipes"],
        "summary": "Get personalized recipe recommendations",
        "security": [{"bearerAuth": []}],
        "parameters": [
          {
            "name": "refresh",
            "in": "query",
            "required": false,
            "schema": {"type": "boolean"},
            "description": "Set true to request refreshed recommendations"
          }
        ],
        "responses": {
          "200": {"description": "Personalized recipe list"},
          "401": {"description": "Unauthorized"}
        }
      }
    },
    "/api/recipes/history": {
      "get": {
        "tags": ["Recipes"],
        "summary": "Get recipes generated by the current user",
        "security": [{"bearerAuth": []}],
        "responses": {
          "200": {"description": "Recipe history"},
          "401": {"description": "Unauthorized"}
        }
      }
    },
    "/api/favorites": {
      "get": {
        "tags": ["Favorites"],
        "summary": "Get the current user's favorite recipes",
        "security": [{"bearerAuth": []}],
        "responses": {
          "200": {"description": "Favorite recipes"},
          "401": {"description": "Unauthorized"}
        }
      },
      "post": {
        "tags": ["Favorites"],
        "summary": "Add a recipe to favorites",
        "security": [{"bearerAuth": []}],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": ["recipe_id"],
                "properties": {
                  "recipe_id": {"type": "integer", "format": "int64"}
                }
              }
            }
          }
        },
        "responses": {
          "201": {"description": "Recipe added to favorites"},
          "400": {"description": "Invalid recipe ID"},
          "401": {"description": "Unauthorized"},
          "404": {"description": "Recipe not found"}
        }
      }
    },
    "/api/favorites/{recipeID}": {
      "delete": {
        "tags": ["Favorites"],
        "summary": "Remove a recipe from favorites",
        "security": [{"bearerAuth": []}],
        "parameters": [
          {
            "name": "recipeID",
            "in": "path",
            "required": true,
            "schema": {"type": "integer", "format": "int64"}
          }
        ],
        "responses": {
          "200": {"description": "Recipe removed from favorites"},
          "400": {"description": "Invalid recipe ID"},
          "401": {"description": "Unauthorized"}
        }
      }
    },
    "/api/recipes/image": {
      "post": {
        "tags": ["Images"],
        "summary": "Search for a dish image",
        "security": [{"bearerAuth": []}],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": ["dish_name"],
                "properties": {
                  "dish_name": {"type": "string"}
                }
              }
            }
          }
        },
        "responses": {
          "200": {"description": "Image search result"},
          "400": {"description": "Image search failed"},
          "401": {"description": "Unauthorized"}
        }
      }
    }
  }
}`

	_, _ = w.Write([]byte(spec))
}

// ======================================
// GET USER PROFILE
// ======================================

func (c *MainController) GetProfile(
	w http.ResponseWriter,
	r *http.Request,
) {

	userID, ok := r.Context().Value(userIDKey).(int)

	if !ok {
		writeJSON(
			w,
			http.StatusUnauthorized,
			map[string]string{
				"error": "пользователь не авторизован",
			},
		)
		return
	}

	user, err := c.service.GetUserProfile(userID)

	if err != nil {
		writeJSON(
			w,
			http.StatusInternalServerError,
			map[string]string{
				"error": "не удалось загрузить профиль",
			},
		)
		return
	}

	writeJSON(
		w,
		http.StatusOK,
		map[string]string{
			"username":    user.Username,
			"preferences": user.Preferences,
		},
	)
}

// ======================================
// UPDATE USER PREFERENCES
// ======================================

func (c *MainController) UpdatePreferences(
	w http.ResponseWriter,
	r *http.Request,
) {

	userID, ok := r.Context().Value(userIDKey).(int)

	if !ok {
		writeJSON(
			w,
			http.StatusUnauthorized,
			map[string]string{
				"error": "пользователь не авторизован",
			},
		)
		return
	}

	var req struct {
		Preferences string `json:"preferences"`
	}

	decoder := json.NewDecoder(
		http.MaxBytesReader(w, r.Body, 4096),
	)

	if err := decoder.Decode(&req); err != nil {
		writeJSON(
			w,
			http.StatusBadRequest,
			map[string]string{
				"error": "некорректный JSON",
			},
		)
		return
	}

	preferences := strings.TrimSpace(req.Preferences)

	if len([]rune(preferences)) > 1000 {
		writeJSON(
			w,
			http.StatusBadRequest,
			map[string]string{
				"error": "максимальная длина предпочтений — 1000 символов",
			},
		)
		return
	}

	err := c.service.UpdateUserPreferences(
		userID,
		preferences,
	)

	if err != nil {
		writeJSON(
			w,
			http.StatusInternalServerError,
			map[string]string{
				"error": "не удалось сохранить предпочтения",
			},
		)
		return
	}

	writeJSON(
		w,
		http.StatusOK,
		map[string]string{
			"message":     "preferences updated",
			"preferences": preferences,
		},
	)
}
