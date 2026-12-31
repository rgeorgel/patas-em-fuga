# syntax=docker/dockerfile:1
# O SDK roda na arquitetura de quem constrói; o resultado é portátil e serve em amd64 e arm64.
FROM --platform=$BUILDPLATFORM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Patas.Api.csproj .
RUN dotnet restore
COPY *.cs appsettings.json ./
RUN dotnet publish --no-restore -c Release -o /app /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine
WORKDIR /app
COPY --from=build /app .
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Patas.Api.dll"]
